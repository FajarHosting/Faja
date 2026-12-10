import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { AuditLog, CommissionLedger, Order } from "@/models";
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
          await CommissionLedger.updateOne(
            { order: order._id },
            { $setOnInsert: { order: order._id, worker: order.worker, amount: 500, status: "EARNED" } },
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
