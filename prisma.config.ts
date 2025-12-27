import "dotenv/config"; // Loads .env files automatically
import { defineConfig, env } from "@prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma", // Adjust if your schema is in a subfolder, e.g., "prisma/schema.prisma"
  datasource: {
    url: env("DATABASE_URL"),
  },
});