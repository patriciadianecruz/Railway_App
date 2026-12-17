import { Body, Controller, Get, Headers, Inject, Patch, Post, Res } from "@nestjs/common";
import { UserService } from "./user.service.js";

class AppController {
  constructor(userService) { this.userService = userService; }
  health() {
    return {
      success: true,
      message: "NestJS backend is running!",
      database: "Neon Postgres configured through Prisma",
    };
  }
  register(body) { return this.userService.register(body); }
  async login(body, response) {
    const result = await this.userService.login(body);
    response.setHeader("Set-Cookie", this.userService.createSessionCookie(result.sessionToken));
    const { sessionToken, ...loginResult } = result;
    return loginResult;
  }
  profile(cookieHeader) {
    const uid = this.userService.getSessionUid(cookieHeader);
    return this.userService.getProfile(uid);
  }
  updateProfile(cookieHeader, body) {
    const uid = this.userService.getSessionUid(cookieHeader);
    return this.userService.updateProfile(uid, body);
  }
    async deactivateAccount(cookieHeader, response) {
    const uid = this.userService.getSessionUid(cookieHeader);
    const result = await this.userService.deactivateAccount(uid);
    response.setHeader("Set-Cookie", this.userService.clearSessionCookie());
    return result;
  }
  logout(response) {
    response.setHeader("Set-Cookie", this.userService.clearSessionCookie());
    return { success: true, message: "Logged out." };
  }
}

Controller("api")(AppController);

Inject(UserService)(
    AppController,
    undefined,
    0
);

// Health
Get("health")(
    AppController.prototype,
    "health",
    Object.getOwnPropertyDescriptor(
        AppController.prototype,
        "health"
    )
);

// Register
Post("auth/register")(
    AppController.prototype,
    "register",
    Object.getOwnPropertyDescriptor(
        AppController.prototype,
        "register"
    )
);

Body()(
    AppController.prototype,
    "register",
    0
);

// Login
Post("auth/login")(
    AppController.prototype,
    "login",
    Object.getOwnPropertyDescriptor(
        AppController.prototype,
        "login"
    )
);

Body()(
    AppController.prototype,
    "login",
    0
);

Res({ passthrough: true })(
    AppController.prototype,
    "login",
    1
);

// Profile
Get("auth/profile")(
    AppController.prototype,
    "profile",
    Object.getOwnPropertyDescriptor(
        AppController.prototype,
        "profile"
    )
);

Headers("cookie")(
    AppController.prototype,
    "profile",
    0
);

// Update Profile
Patch("auth/profile")(
    AppController.prototype,
    "updateProfile",
    Object.getOwnPropertyDescriptor(
        AppController.prototype,
        "updateProfile"
    )
);

Headers("cookie")(
    AppController.prototype,
    "updateProfile",
    0
);

Body()(
    AppController.prototype,
    "updateProfile",
    1
);

// Deactivate account
Post("auth/deactivate")(
  AppController.prototype,
  "deactivateAccount",
  Object.getOwnPropertyDescriptor(
    AppController.prototype,
    "deactivateAccount"
  )
);

Headers("cookie")(
  AppController.prototype,
  "deactivateAccount",
  0
);

Res({ passthrough: true })(
  AppController.prototype,
  "deactivateAccount",
  1
);

// Logout
Post("auth/logout")(
    AppController.prototype,
    "logout",
    Object.getOwnPropertyDescriptor(
        AppController.prototype,
        "logout"
    )
);

Res({ passthrough: true })(
    AppController.prototype,
    "logout",
    0
);

export { AppController };
