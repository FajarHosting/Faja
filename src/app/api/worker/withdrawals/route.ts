import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { requireWorker } from "@/lib/security";
import { CommissionLedger, Withdrawal, AuditLog, User } from "@/models";
const schema = z.object({ amount: z.number().int().min(10000).max(100000000), method: z.enum(["BANK_TRANSFER", "DANA", "OVO", "GOPAY", "SHOPEEPAY"]), accountName: z.string().trim().min(2).max(100), accountNumber: z.string().trim().min(5).max(40) });
export async function POST(req: NextRequest) {
  try {
    const worker = await requireWorker(); const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Data penarikan tidak valid. Minimal penarikan Rp10.000." }, { status: 400 });
    await connectDB(); const session = await mongoose.startSession(); let created: unknown = null;
    try { await session.withTransaction(async () => {
      const workerId = new mongoose.Types.ObjectId(worker._id);
      await User.updateOne({ _id: workerId, role: "WORKER", active: true }, { $inc: { withdrawalVersion: 1 } }, { session });
      const [commissionRows, withdrawalRows] = await Promise.all([
        CommissionLedger.aggregate([{ $match: { worker: workerId, status: { $in: ["AVAILABLE", "EARNED"] } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).session(session),
        Withdrawal.aggregate([{ $match: { worker: workerId, status: { $in: ["PENDING", "PROCESSING"] } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]).session(session)
      ]);
      const available = Math.max(0, Number(commissionRows[0]?.total || 0) - Number(withdrawalRows[0]?.total || 0));
      if (parsed.data.amount > available) throw new Error("INSUFFICIENT_BALANCE");
      const [withdrawal] = await Withdrawal.create([{ worker: worker._id, ...parsed.data, status: "PENDING" }], { session });
      await AuditLog.create([{ actor: worker._id, actorRole: "WORKER", action: "WITHDRAWAL_REQUESTED", targetType: "Withdrawal", targetId: String(withdrawal._id), metadata: { amount: parsed.data.amount, method: parsed.data.method } }], { session });
      created = { id: String(withdrawal._id), amount: withdrawal.amount, status: withdrawal.status, createdAt: withdrawal.createdAt };
    }); } finally { await session.endSession(); }
    return NextResponse.json({ ok: true, withdrawal: created }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : ""; const status = message === "UNAUTHORIZED" ? 401 : message === "INSUFFICIENT_BALANCE" ? 409 : 500;
    return NextResponse.json({ error: message === "INSUFFICIENT_BALANCE" ? "Saldo komisi tersedia tidak mencukupi." : status === 401 ? "Sesi pekerja tidak valid." : "Pengajuan penarikan gagal." }, { status });
  }
}
