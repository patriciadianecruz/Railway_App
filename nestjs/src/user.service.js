import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./prisma/db.js";

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = "avasia_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const fields = ["fullName", "nickname", "address", "birthday", "contactNumber", "username", "email", "password"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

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

function publicUser(record) {
  const birthday = record.birthday instanceof Date
    ? record.birthday.toISOString().slice(0, 10)
    : String(record.birthday).slice(0, 10);
  const { date, age } = parseBirthday(birthday);
  return {
    id: record.id,
    uid: record.uid,
    fullName: record.full_name,
    nickname: record.nickname,
    address: record.address,
    birthday: date.toISOString().slice(0, 10),
    contactNumber: record.contact_no,
    username: record.username,
    email: record.email,
    age,
    status: record.isActive,
    createdAt: record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt,
  };
}

function isUniqueConflict(error) {
  return error?.code === "23505" || error?.cause?.code === "23505" || /unique constraint/i.test(error?.message || "");
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 bytes.");
  }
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
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new BadRequestException("Send the signup form as a JSON object.");
    }
    const user = Object.fromEntries(fields.map((field) => [
      field,
      typeof payload[field] === "string" ? (field === "password" ? payload[field] : payload[field].trim()) : "",
    ]));
    user.email = user.email.toLowerCase();
    user.username = user.username.toLowerCase();
    if (fields.some((field) => !user[field])) throw new BadRequestException("Please fill out all fields.");
    if (!emailPattern.test(user.email)) throw new BadRequestException("Please enter a valid email address.");
    if (!/^\d+$/.test(user.contactNumber)) throw new BadRequestException("Contact number must contain numbers only.");
    if (!passwordPattern.test(user.password)) {
      throw new BadRequestException("Password needs at least 8 characters, uppercase and lowercase letters, a number, and a special character.");
    }
    const { date: birthday, age } = parseBirthday(user.birthday);

    const existingUsername = await db.orm.public.User.whereUnique({ username: user.username }).first();
    const existingEmail = await db.orm.public.User.whereUnique({ email: user.email }).first();
    if (existingUsername || existingEmail) throw new ConflictException("That username or email is already registered.");

    try {
      const saved = await db.orm.public.User.create({
        full_name: user.fullName,
        nickname: user.nickname,
        address: user.address,
        birthday,
        contact_no: user.contactNumber,
        username: user.username,
        email: user.email,
        passwordHash: await hashPassword(user.password),
        isActive: 1,
      });
      return { success: true, message: "Registration saved to Neon Postgres.", user: { ...publicUser(saved), age } };
    } catch (error) {
      if (isUniqueConflict(error)) throw new ConflictException("That username or email is already registered.");
      throw error;
    }
  }

  async login(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new BadRequestException("Send the login form as a JSON object.");
    }
    const identifier = typeof payload.identifier === "string" ? payload.identifier.trim().toLowerCase() : "";
    const password = typeof payload.password === "string" ? payload.password : "";
    if (!identifier || !password) throw new BadRequestException("Enter your username or email and password.");

    const byUsername = await db.orm.public.User.whereUnique({ username: identifier }).first();
    const account = byUsername || await db.orm.public.User.whereUnique({ email: identifier }).first();
    if (!account || account.isActive !== 1 || !(await passwordMatches(password, account.passwordHash))) {
      throw new UnauthorizedException("Username/email or password is incorrect.");
    }
    return {
      success: true,
      message: "Login successful.",
      sessionToken: createSessionToken(account.uid),
      user: publicUser(account),
    };
  }

  getSessionUid(cookieHeader) {
    return sessionUidFromCookie(cookieHeader);
  }

  async getProfile(uid) {
    const account = await db.orm.public.User.whereUnique({ uid }).first();
    if (!account || account.isActive !== 1) throw new UnauthorizedException("Please log in to continue.");
    return { success: true, user: publicUser(account) };
  }

  async updateProfile(uid, payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new BadRequestException("Send the profile fields as a JSON object.");
    }
    const user = Object.fromEntries(["fullName", "nickname", "address", "birthday", "contactNumber"].map((field) => [
      field,
      typeof payload[field] === "string" ? payload[field].trim() : "",
    ]));
    if (Object.values(user).some((value) => !value)) throw new BadRequestException("Please fill out all editable profile fields.");
    if (!/^\d+$/.test(user.contactNumber)) throw new BadRequestException("Contact number must contain numbers only.");
    const { date: birthday } = parseBirthday(user.birthday);
    const updated = await db.orm.public.User.whereUnique({ uid }).update({
      full_name: user.fullName,
      nickname: user.nickname,
      address: user.address,
      birthday,
      contact_no: user.contactNumber,
    });
    if (!updated || updated.isActive !== 1) throw new UnauthorizedException("Please log in to continue.");
    return { success: true, message: "Profile updated in Neon Postgres.", user: publicUser(updated) };
  }

  async deactivateAccount(uid) {
    const updated = await db.orm.public.User.whereUnique({ uid }).update({
      isActive: 0,
    });

    if (!updated) {
      throw new UnauthorizedException("Please log in to continue.");
    }

    return {
      success: true,
      message: "Your account has been deactivated.",
    };
  }

  clearSessionCookie() {
    return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
  }

  createSessionCookie(token) {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_SECONDS}${secure}`;
  }
}

Injectable()(UserService);
export { UserService };
