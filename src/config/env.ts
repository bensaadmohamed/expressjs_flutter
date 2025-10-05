import dotenv from "dotenv";
dotenv.config();

export const {
  PORT,
  NODE_ENV,
  FRONTEND_URL,
  JWT_SECRET,
  JWT_REFRESH_SECRET,
  GOOGLE_CLIENT_ID,
} = process.env;

if (!JWT_SECRET || !JWT_REFRESH_SECRET || !GOOGLE_CLIENT_ID) {
  throw new Error("❌ Missing environment variables in .env");
}
