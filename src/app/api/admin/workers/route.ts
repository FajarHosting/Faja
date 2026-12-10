import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { User, Referral, AuditLog } from "@/models";

export async function GET() {
  try {
    await requireAdmin(); await connectDB();
    const workers = await User.find({ role: "WORKER" }).select("name email username active createdAt").sort({ createdAt: -1 }).lean();
    const refs = await Referral.find({ worker: { $in: workers.map(w => w._id) } }).lean();
    return NextResponse.json({ workers: workers.map(w => ({ ...w, id: String(w._id), referralCode: refs.find(r => String(r.worker) === String(w._id))?.code || null })) });
  } catch { return NextResponse.json({ error: "Tidak memiliki akses." }, { status: 401 }); }
}
export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin(); await connectDB();
    const body = await req.json();
    const name = String(body.name || "").trim(), email = String(body.email || "").trim().toLowerCase(), username = String(body.username || "").trim().toLowerCase(), password = String(body.password || "");
    if (!name || !email.includes("@") || !/^[a-z0-9._-]{3,30}$/.test(username) || password.length < 10) return NextResponse.json({ error: "Nama, email, username valid, dan password minimal 10 karakter wajib diisi." }, { status: 400 });
    if (await User.exists({ $or: [{ email }, { username }] })) return NextResponse.json({ error: "Email atau username sudah digunakan." }, { status: 409 });
    const worker = await User.create({ name, email, username, passwordHash: await bcrypt.hash(password, 12), role: "WORKER", active: true });
    const code = `FJR${randomBytes(4).toString("hex").toUpperCase()}`;
    await Referral.create({ code, worker: worker._id, active: true });
    await AuditLog.create({ actor: admin._id, actorRole: "ADMIN", action: "WORKER_CREATED", targetType: "User", targetId: String(worker._id), metadata: { username, referralCode: code } });
    return NextResponse.json({ ok: true, worker: { id: String(worker._id), name, email, username, referralCode: code, referralUrl: `/ref/${code}` } }, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e instanceof Error && e.message === "UNAUTHORIZED" ? "Tidak memiliki akses." : "Gagal membuat akun pekerja." }, { status: 500 }); }
}
