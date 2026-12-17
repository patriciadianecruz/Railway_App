import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";

const app = await NestFactory.create(AppModule);

// const frontendOrigins = [
//   process.env.FRONTEND_URL,
  
// ].filter(Boolean);

app.enableCors({
  origin: [
    "http://localhost:3000",
    "https://railwayapp-production-77f2ae11.up.railway.app",
    "http://localhost",
    "https://localhost",
    "capacitor://localhost",
  ],
  credentials: true,
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
});

const port = Number(process.env.PORT) || 3001;
await app.listen(port, "0.0.0.0");
