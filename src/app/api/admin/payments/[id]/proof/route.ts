import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Payment } from "@/models";
import { requireAdmin } from "@/lib/security";
export const runtime="nodejs";
export async function GET(_req:Request,ctx:{params:Promise<{id:string}>}) {
 try {
  await requireAdmin();const {id}=await ctx.params;await connectDB();
  const payment=await Payment.findById(id).select("+proof.data").lean();
  if(!payment?.proof?.data)return NextResponse.json({error:"Bukti tidak ditemukan."},{status:404});
  return new NextResponse(new Uint8Array(payment.proof.data as Buffer),{headers:{"Content-Type":payment.proof.mimeType||"application/octet-stream","Content-Disposition":"inline; filename=\"payment-proof\"","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Gagal membuka bukti."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
