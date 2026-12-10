import {NextRequest,NextResponse} from "next/server";
import {connectDB} from "@/lib/db";
import {AuditLog,Order} from "@/models";
import {requireAdmin} from "@/lib/security";
export async function POST(_req:NextRequest,ctx:{params:Promise<{orderNo:string}>}){
 try{
  const admin=await requireAdmin();const {orderNo}=await ctx.params;await connectDB();
  const order=await Order.findOne({_id:{$exists:true},orderNo,paymentStatus:"PAID",orderStatus:"PROCESSING"});
  if(!order)return NextResponse.json({error:"Order tidak ditemukan atau belum siap diselesaikan."},{status:409});
  order.orderStatus="COMPLETED";await order.save();
  await AuditLog.create({actor:admin._id,actorRole:"ADMIN",action:"ORDER_MARKED_COMPLETED",targetType:"Order",targetId:String(order._id),metadata:{orderNo}});
  return NextResponse.json({ok:true});
 }catch(e){return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Gagal memperbarui order."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500});}
}
