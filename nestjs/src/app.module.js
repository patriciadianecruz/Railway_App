import { Module } from "@nestjs/common";
import { AppController } from "./app.controller.js";
import { UserService } from "./user.service.js";

class AppModule {}
Module({ controllers: [AppController], providers: [UserService] })(AppModule);

export { AppModule };
