import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User, AuditLog } from "@/models";
import { loginSchema } from "@/lib/validation";
import { setAdminSession } from "@/lib/security";
export async function POST(req: NextRequest) {
  try {
    const parsed = loginSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Periksa username/email dan password." }, { status: 400 });
    await connectDB();
    const identity = parsed.data.identity.toLowerCase();
    const user = await User.findOne({ $or: [{ email: identity }, { username: identity }], role: "WORKER", active: true }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return NextResponse.json({ error: "Akun atau password tidak valid." }, { status: 401 });
    await setAdminSession(String(user._id));
    await AuditLog.create({ actor: user._id, actorRole: "WORKER", action: "WORKER_LOGIN", targetType: "User", targetId: String(user._id) });
    return NextResponse.json({ ok: true, redirect: "/worker/dashboard" });
  } catch (e) { console.error("[WORKER_LOGIN_ERROR]", e instanceof Error ? e.message : "unknown"); return NextResponse.json({ error: "Login belum dapat diproses." }, { status: 503 }); }
}
