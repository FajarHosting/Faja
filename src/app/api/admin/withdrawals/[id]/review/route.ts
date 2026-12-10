import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { Withdrawal, AuditLog } from "@/models";
const schema = z.object({ decision: z.enum(["PROCESSING", "PAID", "REJECTED"]), note: z.string().max(500).optional() });
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try { const admin = await requireAdmin(); const { id } = await ctx.params; const parsed = schema.safeParse(await req.json());
    if (!mongoose.isValidObjectId(id) || !parsed.success) return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
    await connectDB(); const withdrawal = await Withdrawal.findById(id);
    if (!withdrawal) return NextResponse.json({ error: "Pengajuan tidak ditemukan." }, { status: 404 });
    if (withdrawal.status !== "PENDING" && !(withdrawal.status === "PROCESSING" && ["PAID", "REJECTED"].includes(parsed.data.decision))) return NextResponse.json({ error: "Status pengajuan sudah berubah." }, { status: 409 });
    withdrawal.status = parsed.data.decision; withdrawal.reviewedBy = admin._id; withdrawal.reviewedAt = new Date(); withdrawal.reviewNote = parsed.data.note || ""; await withdrawal.save();
    await AuditLog.create({ actor: admin._id, actorRole: "ADMIN", action: `WITHDRAWAL_${parsed.data.decision}`, targetType: "Withdrawal", targetId: String(withdrawal._id), metadata: { amount: withdrawal.amount, note: parsed.data.note || "" } });
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error && error.message === "UNAUTHORIZED" ? "Unauthorized" : "Gagal memperbarui pengajuan." }, { status: error instanceof Error && error.message === "UNAUTHORIZED" ? 401 : 500 }); }
}
