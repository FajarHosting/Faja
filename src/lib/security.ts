import "@/lib/env";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { User } from "@/models";
import { connectDB } from "@/lib/db";
const COOKIE = "fajar_admin";
function secret() { const s = process.env.SESSION_SECRET; if (!s || s.length < 32) throw new Error("SESSION_SECRET minimal 32 karakter."); return s; }
export function hashToken(token: string) { return createHash("sha256").update(token).digest("hex"); }
export function createAccessToken() { return randomBytes(32).toString("hex"); }
function sign(payload: string) { return createHmac("sha256", secret()).update(payload).digest("hex"); }
export async function setAdminSession(userId: string) {
  const exp = Date.now() + 1000 * 60 * 60 * 12;
  const payload = `${userId}.${exp}`;
  const value = `${payload}.${sign(payload)}`;
  (await cookies()).set(COOKIE, value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: new Date(exp) });
}
export async function clearAdminSession() { (await cookies()).delete(COOKIE); }
type AdminSessionUser = {
  _id: unknown;
  name: string;
  email: string;
  username: string;
  role: "ADMIN" | "WORKER";
};

export async function getSessionUser() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const [id, exp, sig] = value.split(".");
  const payload = `${id}.${exp}`;
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  const expected = Buffer.from(sign(payload), "hex"), actual = Buffer.from(sig, "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  await connectDB();
  const user = (await User.findOne({ _id: id, active: true })
    .select("_id name email username role")
    .lean()) as unknown as AdminSessionUser | null;
  return user ? { ...user, _id: String(user._id) } : null;
}
export async function getAdmin() { const user = await getSessionUser(); return user?.role === "ADMIN" ? user : null; }
export async function requireAdmin() { const admin = await getAdmin(); if (!admin) throw new Error("UNAUTHORIZED"); return admin; }
export async function requireWorker() { const user = await getSessionUser(); if (!user || user.role !== "WORKER") throw new Error("UNAUTHORIZED"); return user; }
