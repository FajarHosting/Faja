import "@/lib/env";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Order, Payment, AuditLog } from "@/models";
import { hashToken } from "@/lib/security";
export const runtime = "nodejs";
export async function POST(req: NextRequest, ctx: { params: Promise<{orderNo:string}> }) {
 const { orderNo } = await ctx.params;
 const form = await req.formData().catch(()=>null);
 if (!form) return NextResponse.json({error:"Form tidak valid."},{status:400});
 const token = String(form.get("token")||""); const file = form.get("proof");
 if (!token || !(file instanceof File)) return NextResponse.json({error:"Token dan bukti pembayaran wajib diisi."},{status:400});
 const maxBytes = Math.min(Number(process.env.PAYMENT_PROOF_MAX_BYTES) || 4 * 1024 * 1024, 4 * 1024 * 1024);
 if (!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type) || file.size > maxBytes || file.size===0) return NextResponse.json({error:"Format JPG, PNG, WEBP, PDF maksimal 4 MB."},{status:400});
 const bytes = Buffer.from(await file.arrayBuffer());
 const sig = bytes.subarray(0,8).toString("hex");
 const valid = file.type==="image/jpeg" ? sig.startsWith("ffd8ff") : file.type==="image/png" ? sig==="89504e470d0a1a0a" : file.type==="application/pdf" ? bytes.subarray(0,5).toString()==="%PDF-" : file.type==="image/webp" ? bytes.subarray(0,4).toString()==="RIFF" && bytes.subarray(8,12).toString()==="WEBP" : false;
 if (!valid) return NextResponse.json({error:"Isi file tidak sesuai dengan tipe yang dikirim."},{status:400});
 try {
  await connectDB();
  const order = await Order.findOne({orderNo,accessTokenHash:hashToken(token)});
  if (!order) return NextResponse.json({error:"Pesanan tidak ditemukan."},{status:404});
  if (order.paymentStatus!=="WAITING_PAYMENT" && order.paymentStatus!=="REJECTED") return NextResponse.json({error:"Status pembayaran tidak menerima bukti baru."},{status:409});
  if (order.expiresAt < new Date()) return NextResponse.json({error:"Batas waktu pembayaran telah berakhir."},{status:410});
  await Payment.findOneAndUpdate({order:order._id},{status:"PROOF_SUBMITTED",proof:{data:bytes,mimeType:file.type,originalName:file.name.slice(0,120),uploadedAt:new Date()}});
  order.paymentStatus="PROOF_SUBMITTED"; await order.save();
  await AuditLog.create({action:"PAYMENT_PROOF_UPLOADED",targetType:"Order",targetId:String(order._id),metadata:{orderNo}});
  return NextResponse.json({ok:true,status:"PROOF_SUBMITTED"});
 } catch { return NextResponse.json({error:"Upload bukti gagal."},{status:503}); }
}
