import "@/lib/env";
import {NextResponse} from "next/server";
import {createDecipheriv} from "node:crypto";
import {connectDB} from "@/lib/db";
import {AccountInventory,AuditLog,Order} from "@/models";
import {requireAdmin} from "@/lib/security";
export const runtime = "nodejs";
type CredentialInventory = {
  iv: string;
  authTag: string;
  encryptedCredential: string;
};
export async function GET(_req:Request,ctx:{params:Promise<{orderNo:string}>}){
 try{
  const admin=await requireAdmin();const {orderNo}=await ctx.params;await connectDB();
  const order=await Order.findOne({orderNo,paymentStatus:"PAID"});
  if(!order)return NextResponse.json({error:"Order belum dibayar atau tidak ditemukan."},{status:404});
  const raw=process.env.ACCOUNT_ENCRYPTION_KEY;if(!raw||Buffer.from(raw,"hex").length!==32)throw new Error("KEY_CONFIG");
  const docs=await AccountInventory.find({order:order._id,status:"SOLD"}).select("+encryptedCredential +iv +authTag").lean<CredentialInventory[]>();
  const credentials=docs.map((d: CredentialInventory)=>{
   const decipher=createDecipheriv("aes-256-gcm",Buffer.from(raw,"hex"),Buffer.from(d.iv,"hex"));
   decipher.setAuthTag(Buffer.from(d.authTag,"hex"));
   return Buffer.concat([decipher.update(Buffer.from(d.encryptedCredential,"base64")),decipher.final()]).toString("utf8");
  });
  await AuditLog.create({actor:admin._id,actorRole:"ADMIN",action:"ORDER_CREDENTIALS_VIEWED",targetType:"Order",targetId:String(order._id),metadata:{orderNo,count:credentials.length}});
  return NextResponse.json({orderNo,customer:order.customer,credentials});
 }catch(e){return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Gagal membuka data akses."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500});}
}
