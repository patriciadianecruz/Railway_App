/* Legacy localStorage-backed registration service retained but disabled.
import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";

const fields = ["fullName", "nickname", "address", "birthday", "contactNumber", "username", "email", "password"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

class AppService {
  register(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new BadRequestException("Send the signup form as a JSON object.");
    }
    const user = Object.fromEntries(fields.map((field) => [field, typeof payload[field] === "string" ? payload[field].trim() : ""]));
    user.email = user.email.toLowerCase();
    if (fields.some((field) => !user[field])) throw new BadRequestException("Please fill out all fields.");
    if (!emailPattern.test(user.email)) throw new BadRequestException("Please enter a valid email address.");
    if (!/^\d+$/.test(user.contactNumber)) throw new BadRequestException("Contact number must contain numbers only.");
    if (!passwordPattern.test(user.password)) throw new BadRequestException("Password needs at least 8 characters, uppercase and lowercase letters, a number, and a special character.");

    const birthdayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(user.birthday);
    if (!birthdayMatch) throw new BadRequestException("Please enter a valid birthday.");
    const [, yearText, monthText, dayText] = birthdayMatch;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const birthDate = new Date(year, month - 1, day);
    if (birthDate.getFullYear() !== year || birthDate.getMonth() !== month - 1 || birthDate.getDate() !== day) {
      throw new BadRequestException("Please enter a valid birthday.");
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (birthDate >= today) throw new BadRequestException("Birthday must be in the past.");
    let age = today.getFullYear() - year;
    if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) age -= 1;

    if (!Array.isArray(payload.existingAccounts)) throw new BadRequestException("Send the saved account identifiers for duplicate checking.");
    const duplicate = payload.existingAccounts.some((saved) =>
      saved && typeof saved === "object" &&
      (String(saved.username || "").trim().toLowerCase() === user.username.toLowerCase() ||
       String(saved.email || "").trim().toLowerCase() === user.email)
    );
    if (duplicate) throw new ConflictException("That username or email is already registered.");

    const { password, ...publicUser } = user;
    return { success: true, message: "Registration details accepted.", user: { ...publicUser, age } };
  }
}

Injectable()(AppService);
export { AppService };

*/
