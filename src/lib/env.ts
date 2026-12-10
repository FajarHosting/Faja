import dotenv from "dotenv";
import path from "node:path";

// Load the repository-root .env for local and deployed server runtimes.
// Existing process environment values take precedence.
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
  override: true
});
