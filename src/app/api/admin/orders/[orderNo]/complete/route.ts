import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { AuditLog, CommissionLedger, Order, StoreSettings } from "@/models";
import { requireAdmin } from "@/lib/security";

export async function POST(_req: NextRequest, ctx: { params: Promise<{ orderNo: string }> }) {
  try {
    const admin = await requireAdmin();
    const { orderNo } = await ctx.params;
    await connectDB();
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const order = await Order.findOne({
          orderNo,
          paymentStatus: "PAID",
          orderStatus: "PROCESSING"
        }).session(session);
        if (!order) throw new Error("ORDER_NOT_READY");

        order.orderStatus = "COMPLETED";
        await order.save({ session });

        if (order.worker) {
          const setting = await StoreSettings.findOne({ key: "worker_commission_percent" }).session(session).lean().exec() as { value?: unknown } | null;
          const configuredRate = Number(setting?.value ?? 10);
          const rate = Number.isFinite(configuredRate) ? Math.min(50, Math.max(0, configuredRate)) : 10;
          const amount = Math.floor(Number(order.total) * rate / 100);
          if (amount > 0) await CommissionLedger.updateOne(
            { order: order._id },
            { $setOnInsert: { order: order._id, worker: order.worker, amount, status: "AVAILABLE" } },
            { upsert: true, session }
          );
        }
        await AuditLog.create([{
          actor: admin._id,
          actorRole: "ADMIN",
          action: "ORDER_MARKED_COMPLETED",
          targetType: "Order",
          targetId: String(order._id),
          metadata: { orderNo }
        }], { session });
      });
    } finally {
      await session.endSession();
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message === "UNAUTHORIZED" ? 401 : message === "ORDER_NOT_READY" ? 409 : 500;
    return NextResponse.json({
      error: message === "UNAUTHORIZED" ? "Unauthorized" :
        message === "ORDER_NOT_READY" ? "Order tidak ditemukan, belum dibayar, atau sudah diproses." :
        "Gagal memperbarui order."
    }, { status });
  }
}
