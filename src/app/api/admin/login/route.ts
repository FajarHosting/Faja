import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User, AuditLog } from "@/models";
import { loginSchema } from "@/lib/validation";
import { setAdminSession } from "@/lib/security";
export async function POST(req: NextRequest) {
 try {
  const body = loginSchema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "Periksa email/username dan password." }, { status: 400 });
  await connectDB();
  const user = await User.findOne({ $or: [{ email: body.data.identity.toLowerCase() }, { username: body.data.identity.toLowerCase() }], role: "ADMIN", active: true }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(body.data.password, user.passwordHash))) return NextResponse.json({ error: "Kredensial tidak valid." }, { status: 401 });
  await setAdminSession(String(user._id));
  await AuditLog.create({ actor: user._id, actorRole: "ADMIN", action: "ADMIN_LOGIN", targetType: "User", targetId: String(user._id) });
  return NextResponse.json({ ok: true, redirect: "/admin/dashboard" });
 } catch (error) {
  // Catat penyebab kegagalan di Vercel Runtime Logs tanpa mencatat kredensial.
  const errorName = error instanceof Error ? error.name : "UnknownError";
  const rawMessage = error instanceof Error ? error.message : "Unknown error";
  const safeMessage = rawMessage.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "[REDACTED_MONGODB_URI]");
  console.error("[ADMIN_LOGIN_ERROR]", { name: errorName, message: safeMessage });

  return NextResponse.json(
    { error: "Login sementara tidak tersedia." },
    { status: 503 }
  );
 }
}
