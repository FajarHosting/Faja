import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Payment } from "@/models";
import { requireAdmin } from "@/lib/security";
export async function GET() {
 try {
  await requireAdmin(); await connectDB();
  const payments = await Payment.find().select("order method status amount createdAt proof.mimeType proof.originalName proof.uploadedAt").populate({path:"order",select:"orderNo customer items total paymentStatus orderStatus createdAt deviceInfo"}).sort({createdAt:-1}).limit(200).lean();
  return NextResponse.json({payments});
 } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Gagal memuat pembayaran."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:503}); }
}
