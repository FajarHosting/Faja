import "dotenv/config";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db";
import { User } from "../src/models";

async function readHiddenPassword(): Promise<string> {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Jalankan create-admin dari terminal interaktif (TTY) agar password tidak tampil di log. Jangan kirim password melalui argumen atau environment variable.");
  }
  output.write("Password (minimal 12 karakter, input disembunyikan): ");
  const tty = process.stdin;
  return new Promise((resolve, reject) => {
    let value = "";
    const wasRaw = tty.isRaw;
    tty.setRawMode(true);
    tty.resume();
    const finish = (error?: Error) => {
      tty.setRawMode(Boolean(wasRaw));
      tty.pause();
      tty.off("data", onData);
      output.write("\n");
      if (error) reject(error); else resolve(value);
    };
    const onData = (buffer: Buffer) => {
      for (const char of buffer.toString("utf8")) {
        if (char === "\r" || char === "\n") { finish(); return; }
        if (char === "\u0003") { finish(new Error("Dibatalkan.")); return; }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    tty.on("data", onData);
  });
}

async function main() {
  await connectDB();
  const existing = await User.findOne({ role: "ADMIN" }).select("_id email username");
  if (existing) {
    console.log(`Admin sudah tersedia: ${existing.email}. Tidak ada akun baru dibuat.`);
    return;
  }
  const rl = readline.createInterface({ input, output });
  const name = (await rl.question("Admin name: ")).trim();
  const email = (await rl.question("Email: ")).trim().toLowerCase();
  const username = (await rl.question("Username: ")).trim().toLowerCase();
  rl.close();
  const password = await readHiddenPassword();
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || username.length < 3 || password.length < 12) {
    throw new Error("Input tidak valid. Password minimal 12 karakter.");
  }
  const duplicate = await User.findOne({ $or: [{ email }, { username }] });
  if (duplicate) throw new Error("Email atau username sudah digunakan.");
  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({ name, email, username, passwordHash, role: "ADMIN", active: true });
  console.log("Admin berhasil dibuat. Password tidak ditampilkan.");
}

main()
  .catch(error => { console.error(error instanceof Error ? error.message : "Gagal membuat admin."); process.exitCode = 1; })
  .finally(async () => { await mongoose.disconnect().catch(() => undefined); });
