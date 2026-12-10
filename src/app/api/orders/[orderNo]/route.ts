import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Order } from "@/models";
import { hashToken } from "@/lib/security";

export async function GET(req: NextRequest, ctx: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await ctx.params;
  const authorization = req.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token || token.length < 32) {
    return NextResponse.json({ error: "Token akses diperlukan." }, { status: 401 });
  }
  try {
    await connectDB();
    const order = await Order.findOne({
      orderNo,
      accessTokenHash: hashToken(token)
    }).select("orderNo customer.name items subtotal total paymentMethod paymentStatus orderStatus expiresAt createdAt updatedAt").lean();
    if (!order) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ order }, {
      headers: { "Cache-Control": "private, no-store", "Vary": "Authorization" }
    });
  } catch {
    return NextResponse.json({ error: "Gagal memuat pesanan." }, { status: 503 });
  }
}
