import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireWorker } from "@/lib/security";
import { Order, Referral, CommissionLedger, Withdrawal } from "@/models";
export async function GET() {
  try {
    const worker = await requireWorker(); await connectDB();
    const referral = await Referral.findOne({ worker: worker._id, active: true })
      .select("code")
      .lean()
      .exec() as { code?: string } | null;
    const [orders, paid, commissions, withdrawals, recent, history] = await Promise.all([
      Order.countDocuments({ worker: worker._id }),
      Order.countDocuments({ worker: worker._id, paymentStatus: "PAID" }),
      CommissionLedger.aggregate([{ $match: { worker: worker._id, status: { $in: ["AVAILABLE", "EARNED"] } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      Withdrawal.aggregate([{ $match: { worker: worker._id, status: { $in: ["PENDING", "PROCESSING", "PAID"] } } }, { $group: { _id: "$status", total: { $sum: "$amount" } } }]),
      Order.find({ worker: worker._id }).sort({ createdAt: -1 }).limit(20).select("orderNo customer.name total paymentStatus orderStatus createdAt").lean(),
      Withdrawal.find({ worker: worker._id }).sort({ createdAt: -1 }).limit(20).select("amount method accountName accountNumber status reviewNote createdAt reviewedAt").lean()
    ]);
    const withdrawn = withdrawals.filter((x) => x._id === "PAID").reduce((sum, x) => sum + Number(x.total || 0), 0);
    const pending = withdrawals.filter((x) => x._id === "PENDING" || x._id === "PROCESSING").reduce((sum, x) => sum + Number(x.total || 0), 0);
    const earned = Number(commissions[0]?.total || 0);
    return NextResponse.json({ worker: { name: worker.name, username: worker.username }, referralCode: referral?.code || null, stats: { orders, paid, commissions: earned, withdrawn, pending, available: Math.max(0, earned - withdrawn - pending) }, recent, withdrawals: history });
  } catch { return NextResponse.json({ error: "Sesi pekerja tidak valid." }, { status: 401 }); }
}
