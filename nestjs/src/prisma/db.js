import "dotenv/config";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import contractJson from "./contract.json" with { type: "json" };

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required to connect NestJS to Neon Postgres.");
}

export const contract = contractFromJson(contractJson);
export const db = postgres({
  contract,
  url: process.env.DATABASE_URL,
});
