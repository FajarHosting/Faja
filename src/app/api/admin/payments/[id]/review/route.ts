import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { AccountInventory, AuditLog, CommissionLedger, Order, Payment } from "@/models";
import { requireAdmin } from "@/lib/security";
import { z } from "zod";
const schema=z.object({decision:z.enum(["PAID","REJECTED"]),note:z.string().max(500).optional()});
export async function POST(req:NextRequest,ctx:{params:Promise<{id:string}>}) {
 try {
  const admin=await requireAdmin(); const {id}=await ctx.params; const body=schema.safeParse(await req.json());
  if(!mongoose.isValidObjectId(id)||!body.success)return NextResponse.json({error:"Permintaan tidak valid."},{status:400});
  await connectDB(); const session=await mongoose.startSession();
  try {
   await session.withTransaction(async()=>{
    const payment=await Payment.findById(id).session(session);
    if(!payment)throw new Error("NOT_FOUND");
    if(!["PROOF_SUBMITTED","UNDER_REVIEW"].includes(payment.status))throw new Error("INVALID_STATE");
    const order=await Order.findById(payment.order).session(session);
    if(!order)throw new Error("NOT_FOUND");
    payment.status=body.data.decision; payment.reviewedBy=admin._id; payment.reviewedAt=new Date(); payment.reviewNote=body.data.note||"";
    order.paymentStatus=body.data.decision;
    if(body.data.decision==="PAID") {
      order.orderStatus="PROCESSING";
      const inventory=await AccountInventory.find({order:order._id,status:"RESERVED"}).session(session);
      if(inventory.length===0) {
        // Manual products may be delivered by admin; no credential allocation is assumed.
      } else {
        await AccountInventory.updateMany({_id:{$in:inventory.map(i=>i._id)},status:"RESERVED"},{status:"SOLD",soldAt:new Date()},{session});
      }
      if(order.worker) {
        await CommissionLedger.updateOne({order:order._id},{$setOnInsert:{order:order._id,worker:order.worker,amount:500,status:"EARNED"}},{upsert:true,session});
      }
    } else { order.orderStatus="AWAITING_PAYMENT"; }
    await payment.save({session}); await order.save({session});
    await AuditLog.create([{actor:admin._id,actorRole:"ADMIN",action:`PAYMENT_${body.data.decision}`,targetType:"Order",targetId:String(order._id),metadata:{note:body.data.note||""}}],{session});
   });
  } finally { await session.endSession(); }
  return NextResponse.json({ok:true});
 } catch(e) {
  const m=e instanceof Error?e.message:"";
  return NextResponse.json({error:m==="UNAUTHORIZED"?"Unauthorized":m==="NOT_FOUND"?"Data tidak ditemukan.":m==="INVALID_STATE"?"Status pembayaran tidak dapat diverifikasi.":"Verifikasi gagal."},{status:m==="UNAUTHORIZED"?401:m==="NOT_FOUND"?404:m==="INVALID_STATE"?409:500});
 }
}
