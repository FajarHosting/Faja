import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireWorker } from "@/lib/security";
import { Order, Referral, CommissionLedger } from "@/models";
export async function GET() {
  try {
    const worker = await requireWorker(); await connectDB();
    const referral = await Referral.findOne({ worker: worker._id, active: true })
      .select("code")
      .lean()
      .exec() as { code?: string } | null;
    const [orders, paid, commissions, recent] = await Promise.all([
      Order.countDocuments({ worker: worker._id }),
      Order.countDocuments({ worker: worker._id, paymentStatus: "PAID" }),
      CommissionLedger.aggregate([{ $match: { worker: worker._id } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      Order.find({ worker: worker._id }).sort({ createdAt: -1 }).limit(20).select("orderNo customer.name total paymentStatus orderStatus createdAt").lean()
    ]);
    return NextResponse.json({ worker: { name: worker.name, username: worker.username }, referralCode: referral?.code || null, stats: { orders, paid, commissions: commissions[0]?.total || 0 }, recent });
  } catch { return NextResponse.json({ error: "Sesi pekerja tidak valid." }, { status: 401 }); }
}
