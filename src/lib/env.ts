import dotenv from "dotenv";
import path from "node:path";

// Local development: load the root .env when it exists.
// On Vercel, configure secrets as Project Environment Variables.
// Existing process.env values always take precedence.
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
  override: false
});
