import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { AccountInventory, Order, Payment, Product, User, CommissionLedger } from "@/models";
export async function GET() {
 try {
  await requireAdmin(); await connectDB();
  const [revenue,orders,pending,products,inventory,lowStock,workers,commissions,recent] = await Promise.all([
   Order.aggregate([{$match:{paymentStatus:"PAID"}},{$group:{_id:null,total:{$sum:"$total"}}}]),
   Order.countDocuments(), Payment.countDocuments({status:{$in:["WAITING_PAYMENT","PROOF_SUBMITTED","UNDER_REVIEW"]}}),
   Product.countDocuments({active:true}), AccountInventory.countDocuments({status:"AVAILABLE"}),
   AccountInventory.aggregate([{$match:{status:"AVAILABLE"}},{$group:{_id:"$product",n:{$sum:1}}},{$match:{n:{$lte:3}}}]),
   User.countDocuments({role:"WORKER",active:true}), CommissionLedger.aggregate([{$group:{_id:null,total:{$sum:"$amount"}}}]),
   Order.find().sort({createdAt:-1}).limit(8).select("orderNo customer.name total paymentStatus orderStatus createdAt").lean()
  ]);
  return NextResponse.json({stats:{revenue:revenue[0]?.total||0,orders,pendingPayments:pending,products,availableInventory:inventory,lowStock:lowStock.length,workers,commissions:commissions[0]?.total||0},recent});
 } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Dashboard gagal dimuat."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:503}); }
}
