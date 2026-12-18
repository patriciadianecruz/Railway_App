import "dotenv/config";
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import pg from "pg";

const { Pool } = pg;
const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = "avasia_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const fields = ["fullName", "nickname", "address", "birthday", "contactNumber", "username", "email", "password"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const centralPool = new Pool({ connectionString: process.env.DATABASE_URL });
let centralSchemaReady;

function parseBirthday(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new BadRequestException("Please enter a valid birthday.");
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new BadRequestException("Please enter a valid birthday.");
  }
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (date.getTime() >= todayUtc) throw new BadRequestException("Birthday must be in the past.");
  let age = today.getUTCFullYear() - year;
  if (today.getUTCMonth() < month - 1 || (today.getUTCMonth() === month - 1 && today.getUTCDate() < day)) age -= 1;
  return { date, age };
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${key.toString("hex")}`;
}

async function passwordMatches(password, storedHash) {
  if (typeof storedHash !== "string") return false;
  const [scheme, salt, savedHex] = storedHash.split("$");
  if (scheme !== "scrypt" || !salt || !savedHex) return false;
  const saved = Buffer.from(savedHex, "hex");
  const candidate = await scrypt(password, salt, saved.length);
  return candidate.length === saved.length && timingSafeEqual(candidate, saved);
}

function publicUser(account, profile) {
  const birthday = String(profile.birthday).slice(0, 10);
  const { date, age } = parseBirthday(birthday);
  return {
    id: account.id,
    uid: account.uid,
    fullName: profile.full_name,
    nickname: profile.nickname,
    address: profile.address,
    birthday: date.toISOString().slice(0, 10),
    contactNumber: profile.contact_no,
    username: account.username,
    email: account.email,
    age,
    status: account.is_active,
  };
}

function databaseUrl(databaseName) {
  const url = new URL(process.env.DATABASE_URL);
  url.hostname = url.hostname.replace("-pooler", "");
  url.pathname = `/${databaseName}`;
  return url.toString();
}

function quoteIdentifier(identifier) {
  if (!/^[a-z][a-z0-9_]*$/.test(identifier)) throw new Error("Invalid database name.");
  return `"${identifier}"`;
}

async function ensureCentralSchema() {
  if (!centralSchemaReady) {
    centralSchemaReady = centralPool.query(`
      CREATE TABLE IF NOT EXISTS auth_accounts (
        uid text PRIMARY KEY,
        username text NOT NULL UNIQUE,
        email text NOT NULL UNIQUE,
        password_hash text NOT NULL,
        database_name text NOT NULL UNIQUE,
        is_active integer NOT NULL DEFAULT 1
      )
    `);
  }
  await centralSchemaReady;
}

async function createUserDatabase(databaseName, uid, profile) {
  const admin = new Pool({ connectionString: databaseUrl(new URL(process.env.DATABASE_URL).pathname.slice(1)) });
  try {
    await admin.query(`CREATE DATABASE ${quoteIdentifier(databaseName)}`);
  } catch (error) {
    await admin.end();
    throw new ConflictException(
      error?.code === "23505"
        ? "That account database already exists."
        : "The database server could not create your account database. Check that the application role can create databases."
    );
  }
  await admin.end();

  const tenant = new Pool({ connectionString: databaseUrl(databaseName) });
  try {
    await tenant.query(`
      CREATE TABLE profile (
        uid text PRIMARY KEY,
        full_name text NOT NULL,
        nickname text NOT NULL,
        address text NOT NULL,
        birthday date NOT NULL,
        contact_no text NOT NULL
      )
    `);
    await tenant.query(
      `INSERT INTO profile (uid, full_name, nickname, address, birthday, contact_no)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uid, profile.fullName, profile.nickname, profile.address, profile.birthday, profile.contactNumber]
    );
  } catch (error) {
    await tenant.end();
    throw error;
  }
  await tenant.end();
}

async function dropUserDatabase(databaseName) {
  const admin = new Pool({ connectionString: databaseUrl(new URL(process.env.DATABASE_URL).pathname.slice(1)) });
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(databaseName)} WITH (FORCE)`);
  } finally {
    await admin.end();
  }
}

async function withTenantProfile(databaseName, operation) {
  const tenant = new Pool({ connectionString: databaseUrl(databaseName) });
  try {
    return await operation(tenant);
  } finally {
    await tenant.end();
  }
}

async function getCentralAccount(identifier) {
  await ensureCentralSchema();
  const result = await centralPool.query(
    `SELECT uid, username, email, password_hash AS "passwordHash",
            database_name AS "databaseName", is_active AS "is_active",
            NULL::integer AS id
       FROM auth_accounts
      WHERE username = $1 OR email = $1
      LIMIT 1`,
    [identifier]
  );
  return result.rows[0];
}

async function getCentralAccountByUid(uid) {
  await ensureCentralSchema();
  const result = await centralPool.query(
    `SELECT uid, username, email, password_hash AS "passwordHash",
            database_name AS "databaseName", is_active AS "is_active",
            NULL::integer AS id
       FROM auth_accounts WHERE uid = $1`,
    [uid]
  );
  return result.rows[0];
}

async function getTenantProfile(databaseName, uid) {
  return withTenantProfile(databaseName, async (tenant) => {
    const result = await tenant.query(
      `SELECT uid, full_name, nickname, address, birthday::text, contact_no
         FROM profile WHERE uid = $1`,
      [uid]
    );
    return result.rows[0];
  });
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("SESSION_SECRET must contain at least 32 bytes.");
  return secret;
}

function createSessionToken(uid) {
  const expiresAt = Date.now() + SESSION_SECONDS * 1000;
  const content = `${uid}.${expiresAt}`;
  const signature = createHmac("sha256", getSessionSecret()).update(content).digest("base64url");
  return `${content}.${signature}`;
}

function sessionUidFromCookie(cookieHeader) {
  const cookie = typeof cookieHeader === "string"
    ? cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    : undefined;
  if (!cookie) throw new UnauthorizedException("Please log in to continue.");
  let token;
  try { token = decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1)); }
  catch { throw new UnauthorizedException("Your login session is invalid. Please log in again."); }
  const [uid, expiresText, signature, extra] = token.split(".");
  const expiresAt = Number(expiresText);
  if (!uid || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now() || !signature || extra) {
    throw new UnauthorizedException("Your login session has expired. Please log in again.");
  }
  const content = `${uid}.${expiresText}`;
  const expected = createHmac("sha256", getSessionSecret()).update(content).digest();
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new UnauthorizedException("Your login session is invalid. Please log in again.");
  }
  return uid;
}

class UserService {
  async register(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new BadRequestException("Send the signup form as a JSON object.");
    const user = Object.fromEntries(fields.map((field) => [
      field,
      typeof payload[field] === "string" ? (field === "password" ? payload[field] : payload[field].trim()) : "",
    ]));
    user.email = user.email.toLowerCase();
    user.username = user.username.toLowerCase();
    if (fields.some((field) => !user[field])) throw new BadRequestException("Please fill out all fields.");
    if (!emailPattern.test(user.email)) throw new BadRequestException("Please enter a valid email address.");
    if (!/^\d+$/.test(user.contactNumber)) throw new BadRequestException("Contact number must contain numbers only.");
    if (!passwordPattern.test(user.password)) throw new BadRequestException("Password needs at least 8 characters, uppercase and lowercase letters, a number, and a special character.");
    parseBirthday(user.birthday);

    await ensureCentralSchema();
    const duplicate = await centralPool.query(
      "SELECT 1 FROM auth_accounts WHERE username = $1 OR email = $2 LIMIT 1",
      [user.username, user.email]
    );
    if (duplicate.rowCount) throw new ConflictException("That username or email is already registered.");

    const uid = randomUUID();
    const databaseName = `avasia_${uid.replace(/-/g, "")}`;
    try {
      await createUserDatabase(databaseName, uid, user);
      await centralPool.query(
        `INSERT INTO auth_accounts (uid, username, email, password_hash, database_name)
         VALUES ($1, $2, $3, $4, $5)`,
        [uid, user.username, user.email, await hashPassword(user.password), databaseName]
      );
    } catch (error) {
      if (error?.code === "23505") throw new ConflictException("That username or email is already registered.");
      throw error;
    }
    const profile = await getTenantProfile(databaseName, uid);
    const account = await getCentralAccountByUid(uid);
    return { success: true, message: "Account and personal database created.", user: publicUser(account, profile) };
  }

  async login(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new BadRequestException("Send the login form as a JSON object.");
    const identifier = typeof payload.identifier === "string" ? payload.identifier.trim().toLowerCase() : "";
    const password = typeof payload.password === "string" ? payload.password : "";
    if (!identifier || !password) throw new BadRequestException("Enter your username or email and password.");
    const account = await getCentralAccount(identifier);
    if (!account || account.is_active !== 1 || !(await passwordMatches(password, account.passwordHash))) {
      throw new UnauthorizedException("Username/email or password is incorrect.");
    }
    const profile = await getTenantProfile(account.databaseName, account.uid);
    return { success: true, message: "Login successful.", sessionToken: createSessionToken(account.uid), user: publicUser(account, profile) };
  }

  getSessionUid(cookieHeader) { return sessionUidFromCookie(cookieHeader); }

  async getProfile(uid) {
    const account = await getCentralAccountByUid(uid);
    if (!account || account.is_active !== 1) throw new UnauthorizedException("Please log in to continue.");
    const profile = await getTenantProfile(account.databaseName, uid);
    if (!profile) throw new UnauthorizedException("Please log in to continue.");
    return { success: true, user: publicUser(account, profile) };
  }

  async updateProfile(uid, payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new BadRequestException("Send the profile fields as a JSON object.");
    const user = Object.fromEntries(["fullName", "nickname", "address", "birthday", "contactNumber"].map((field) => [
      field,
      typeof payload[field] === "string" ? payload[field].trim() : "",
    ]));
    if (Object.values(user).some((value) => !value)) throw new BadRequestException("Please fill out all editable profile fields.");
    if (!/^\d+$/.test(user.contactNumber)) throw new BadRequestException("Contact number must contain numbers only.");
    parseBirthday(user.birthday);
    const account = await getCentralAccountByUid(uid);
    if (!account || account.is_active !== 1) throw new UnauthorizedException("Please log in to continue.");
    await withTenantProfile(account.databaseName, (tenant) => tenant.query(
      `UPDATE profile SET full_name = $1, nickname = $2, address = $3, birthday = $4, contact_no = $5 WHERE uid = $6`,
      [user.fullName, user.nickname, user.address, user.birthday, user.contactNumber, uid]
    ));
    const profile = await getTenantProfile(account.databaseName, uid);
    return { success: true, message: "Profile updated in your personal database.", user: publicUser(account, profile) };
  }

  async deactivateAccount(uid) {
    await ensureCentralSchema();
    const result = await centralPool.query(
      "UPDATE auth_accounts SET is_active = 0 WHERE uid = $1 RETURNING uid",
      [uid]
    );
    if (!result.rowCount) throw new UnauthorizedException("Please log in to continue.");
    return { success: true, message: "Your account has been deactivated." };
  }

  clearSessionCookie() { return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`; }

  createSessionCookie(token) {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_SECONDS}${secure}`;
  }
}

Injectable()(UserService);
export { UserService };
