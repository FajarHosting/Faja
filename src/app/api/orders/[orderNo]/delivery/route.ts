import "@/lib/env";
import { NextRequest, NextResponse } from "next/server";
import { createDecipheriv } from "node:crypto";
import { connectDB } from "@/lib/db";
import { AccountInventory, AuditLog, Order } from "@/models";
import { hashToken } from "@/lib/security";

export const runtime = "nodejs";
export async function GET(req: NextRequest, ctx: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await ctx.params;
  const authorization = req.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token || token.length < 32) {
    return NextResponse.json({ error: "Token akses diperlukan." }, { status: 401 });
  }

  try {
    await connectDB();
    type DeliveryOrder = {
      _id: unknown;
      orderNo: string;
      customer: { name: string };
      items: unknown[];
    };

    const order = (await Order.findOne({
      orderNo,
      accessTokenHash: hashToken(token),
      paymentStatus: "PAID",
      orderStatus: "COMPLETED"
    }).select("_id orderNo customer.name items").lean()) as unknown as DeliveryOrder | null;

    if (!order) {
      return NextResponse.json({ error: "Akses produk belum tersedia atau token tidak valid." }, { status: 404 });
    }

    const rawKey = process.env.ACCOUNT_ENCRYPTION_KEY;
    if (!rawKey || !/^[a-f0-9]{64}$/i.test(rawKey)) {
      return NextResponse.json({ error: "Konfigurasi keamanan belum tersedia." }, { status: 503 });
    }

    const inventory = await AccountInventory.find({ order: order._id, status: "SOLD" })
      .select("+encryptedCredential +iv +authTag product")
      .populate({ path: "product", select: "name" })
      .lean();

    const credentials = inventory.map((item) => {
      const decipher = createDecipheriv("aes-256-gcm", Buffer.from(rawKey, "hex"), Buffer.from(item.iv, "hex"));
      decipher.setAuthTag(Buffer.from(item.authTag, "hex"));
      const plain = Buffer.concat([
        decipher.update(Buffer.from(item.encryptedCredential, "base64")),
        decipher.final()
      ]).toString("utf8");
      return { productName: item.product?.name || "Produk digital", credential: plain };
    });

    await AuditLog.create({
      action: "CUSTOMER_DELIVERY_ACCESSED",
      targetType: "Order",
      targetId: String(order._id),
      metadata: { orderNo, itemCount: credentials.length }
    });

    return NextResponse.json({
      orderNo: order.orderNo,
      customerName: order.customer.name,
      credentials
    }, { headers: { "Cache-Control": "private, no-store", "Vary": "Authorization" } });
  } catch {
    return NextResponse.json({ error: "Gagal memuat produk. Silakan hubungi admin." }, { status: 503 });
  }
}
