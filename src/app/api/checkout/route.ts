import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { AccountInventory, AuditLog, Order, Payment, PaymentMethod, Product, Referral } from "@/models";
import { checkoutSchema } from "@/lib/validation";
import { createAccessToken, hashToken } from "@/lib/security";

export async function POST(req: NextRequest) {
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data checkout tidak valid.", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  try {
    await connectDB();
    const methodConfig = await PaymentMethod.findOne({ code: data.paymentMethod, enabled: true });
    if (!methodConfig) return NextResponse.json({ error: "Metode pembayaran tidak tersedia." }, { status: 409 });

    const session = await mongoose.startSession();
    const accessToken = createAccessToken();
    const orderNo = `FJR-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(8).toString("hex").toUpperCase()}`;
    let result: { orderNo: string; total: number; accessToken: string; paymentMethod: string; expiresAt: Date } | null = null;
    try {
      await session.withTransaction(async () => {
        // Expire and release old reservations in the same transaction as checkout.
        // This prevents a stale cleanup pass from releasing stock after a concurrent payment approval.
        const expired = await Order.find({
          expiresAt: { $lt: new Date() },
          paymentStatus: "WAITING_PAYMENT"
        }).select("_id").session(session);
        if (expired.length) {
          const expiredIds = expired.map(order => order._id);
          await Order.updateMany(
            { _id: { $in: expiredIds }, paymentStatus: "WAITING_PAYMENT" },
            { $set: { paymentStatus: "EXPIRED", orderStatus: "CANCELLED" } },
            { session }
          );
          await Payment.updateMany(
            { order: { $in: expiredIds }, status: "WAITING_PAYMENT" },
            { $set: { status: "EXPIRED" } },
            { session }
          );
          await AccountInventory.updateMany(
            { order: { $in: expiredIds }, status: "RESERVED" },
            { $set: { status: "AVAILABLE" }, $unset: { order: 1 } },
            { session }
          );
        }

        const ids = data.items.map(i => i.productId);
        const products = await Product.find({ _id: { $in: ids }, active: true }).session(session);
        if (products.length !== new Set(ids).size) throw new Error("PRODUCT_UNAVAILABLE");

        const items: Array<{ product: mongoose.Types.ObjectId; variantId?: string; variantName?: string; name: string; unitPrice: number; quantity: number; lineTotal: number }> = [];
        const inventoryIds: mongoose.Types.ObjectId[] = [];
        let subtotal = 0;
        for (const item of data.items) {
          const product = products.find(p => String(p._id) === item.productId);
          if (!product) throw new Error("PRODUCT_UNAVAILABLE");
          const variants = product.variants || [];
          const variant = variants.length ? variants.find((v: { _id: mongoose.Types.ObjectId; name: string; price: number; active?: boolean }) => String(v._id) === item.variantId && v.active !== false) : null;
          if (variants.length && !variant) throw new Error("VARIANT_UNAVAILABLE");
          const variantId = variant ? String(variant._id) : "default";
          const unitPrice = variant ? variant.price : product.price;
          const inventoryQuery = variants.length
            ? { product: product._id, variantId, status: "AVAILABLE" }
            : { product: product._id, status: "AVAILABLE", $or: [{ variantId: "default" }, { variantId: { $exists: false } }] };
          const picked = await AccountInventory.find(inventoryQuery).sort({ createdAt: 1 }).limit(item.quantity).select("_id").session(session);
          if (picked.length !== item.quantity) throw new Error("OUT_OF_STOCK");
          inventoryIds.push(...picked.map(x => x._id as mongoose.Types.ObjectId));
          subtotal += unitPrice * item.quantity;
          items.push({ product: product._id as mongoose.Types.ObjectId, variantId, variantName: variant?.name || "", name: product.name, unitPrice, quantity: item.quantity, lineTotal: unitPrice * item.quantity });
        }

        let workerId: mongoose.Types.ObjectId | undefined;
        let validReferral: string | undefined;
        if (data.referralCode) {
          const ref = await Referral.findOne({ code: data.referralCode, active: true }).session(session);
          if (ref) { workerId = ref.worker as mongoose.Types.ObjectId; validReferral = ref.code; }
        }
        const now = new Date();
        const [order] = await Order.create([{
          orderNo, accessTokenHash: hashToken(accessToken), customer: data.customer, deviceInfo: data.deviceInfo || "", items,
          subtotal, total: subtotal, paymentMethod: data.paymentMethod, paymentStatus: "WAITING_PAYMENT",
          orderStatus: "WAITING_PAYMENT", referralCode: validReferral, worker: workerId,
          expiresAt: new Date(now.getTime() + methodConfig.expirationMinutes * 60 * 1000), notes: data.notes
        }], { session });

        const reservation = await AccountInventory.updateMany(
          { _id: { $in: inventoryIds }, status: "AVAILABLE" },
          { $set: { status: "RESERVED", order: order._id } }, { session }
        );
        if (reservation.modifiedCount !== inventoryIds.length) throw new Error("OUT_OF_STOCK");

        await Payment.create([{ order: order._id, method: data.paymentMethod, amount: subtotal, status: "WAITING_PAYMENT" }], { session });
        await AuditLog.create([{ action: "ORDER_CREATED", targetType: "Order", targetId: String(order._id), metadata: { orderNo, paymentMethod: data.paymentMethod } }], { session });
        result = { orderNo, total: subtotal, accessToken, paymentMethod: data.paymentMethod, expiresAt: order.expiresAt };
      });
    } finally {
      await session.endSession();
    }
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    const status = msg === "OUT_OF_STOCK" || msg === "PRODUCT_UNAVAILABLE" || msg === "VARIANT_UNAVAILABLE" ? 409 : 500;
    return NextResponse.json({ error: msg === "OUT_OF_STOCK" ? "Stok tidak mencukupi." : msg === "PRODUCT_UNAVAILABLE" ? "Produk tidak tersedia." : msg === "VARIANT_UNAVAILABLE" ? "Varian produk tidak tersedia." : "Checkout gagal. Silakan coba kembali." }, { status });
  }
}
