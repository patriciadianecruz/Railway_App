// Legacy LocalStorage helpers retained for reference; disabled in the Neon/Prisma flow.
// /* Legacy LocalStorage helpers are retained but disabled while Neon/Prisma is active.
// const USERS_KEY = "day6_users";
// const SESSION_KEY = "day6_session";
// 
// function localStorageAvailable() {
//   return typeof window !== "undefined" && Boolean(window.localStorage);
// }
// 
// export function getUsers() {
//   if (!localStorageAvailable()) return [];
//   try {
//     const users = JSON.parse(window.localStorage.getItem(USERS_KEY) || "[]");
//     return Array.isArray(users) ? users.filter((user) => user && typeof user === "object" && !Array.isArray(user)) : [];
//   } catch {
//     return [];
//   }
// }
// 
// export function saveUsers(users) {
//   if (!localStorageAvailable()) throw new Error("Browser storage is unavailable.");
//   if (!Array.isArray(users)) throw new Error("Users must be saved as a list.");
//   try {
//     window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
//   } catch {
//     throw new Error("Could not save accounts in browser localStorage.");
//   }
// }
// 
// export function saveSession(user) {
//   if (!localStorageAvailable()) throw new Error("Browser storage is unavailable.");
//   try {
//     window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
//   } catch {
//     throw new Error("Could not save the login session in browser localStorage.");
//   }
// }
// 
// export function logoutUser() {
//   if (!localStorageAvailable()) return;
//   try { window.localStorage.removeItem(SESSION_KEY); } catch { /* Ignore blocked storage. */ }
// }
// 
// */
