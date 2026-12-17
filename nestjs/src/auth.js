/* Legacy localStorage-backed login helper retained but disabled.
import { BadRequestException, UnauthorizedException } from "@nestjs/common";

export function loginWithLocalAccounts(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new BadRequestException("Send the login form as a JSON object.");
  }
  const identifier = typeof payload.identifier === "string" ? payload.identifier.trim().toLowerCase() : "";
  const password = typeof payload.password === "string" ? payload.password : "";
  if (!identifier || !password) throw new BadRequestException("Enter your username or email and password.");
  if (!Array.isArray(payload.accounts)) throw new BadRequestException("Saved browser accounts are required for this prototype login.");

  const account = payload.accounts.find((saved) => saved && typeof saved === "object" &&
    (String(saved.username || "").trim().toLowerCase() === identifier ||
     String(saved.email || "").trim().toLowerCase() === identifier) &&
    typeof saved.password === "string" && saved.password === password);
  if (!account) throw new UnauthorizedException("Username/email or password is incorrect.");

  const { password: savedPassword, ...user } = account;
  return { success: true, message: "Login successful.", user };
}

*/
