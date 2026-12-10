import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { Withdrawal } from "@/models";
export async function GET() {
  try { await requireAdmin(); await connectDB(); const withdrawals = await Withdrawal.find().populate("worker", "name username email").sort({ createdAt: -1 }).limit(200).lean(); return NextResponse.json({ withdrawals: withdrawals.map(item => ({ ...item, id: String(item._id) })) }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error && error.message === "UNAUTHORIZED" ? "Unauthorized" : "Gagal memuat pengajuan." }, { status: error instanceof Error && error.message === "UNAUTHORIZED" ? 401 : 503 }); }
}
