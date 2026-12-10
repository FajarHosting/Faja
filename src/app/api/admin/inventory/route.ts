import "@/lib/env";
import { NextRequest,NextResponse } from "next/server";
import { createCipheriv,randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { AccountInventory,AuditLog,Product } from "@/models";
import { requireAdmin } from "@/lib/security";
import { z } from "zod";
const schema=z.object({productId:z.string().regex(/^[a-f\d]{24}$/i),credentials:z.array(z.string().trim().min(3).max(2000)).min(1).max(100)});
function encrypt(value:string) {
 const raw=process.env.ACCOUNT_ENCRYPTION_KEY;
 if(!raw) throw new Error("ACCOUNT_ENCRYPTION_KEY belum dikonfigurasi.");
 const key=Buffer.from(raw,"hex"); if(key.length!==32)throw new Error("ACCOUNT_ENCRYPTION_KEY harus 64 karakter hex.");
 const iv=randomBytes(12);const cipher=createCipheriv("aes-256-gcm",key,iv);const encrypted=Buffer.concat([cipher.update(value,"utf8"),cipher.final()]);
 return {encryptedCredential:encrypted.toString("base64"),iv:iv.toString("hex"),authTag:cipher.getAuthTag().toString("hex")};
}
export async function POST(req:NextRequest) {
 try {
  const admin=await requireAdmin();const parsed=schema.safeParse(await req.json());if(!parsed.success)return NextResponse.json({error:"Data stok tidak valid."},{status:400});
  await connectDB();if(!await Product.exists({_id:parsed.data.productId}))return NextResponse.json({error:"Produk tidak ditemukan."},{status:404});
  const docs=parsed.data.credentials.map(c=>({product:parsed.data.productId,...encrypt(c),status:"AVAILABLE"}));
  await AccountInventory.insertMany(docs);
  await AuditLog.create({actor:admin._id,actorRole:"ADMIN",action:"INVENTORY_ADDED",targetType:"Product",targetId:parsed.data.productId,metadata:{quantity:docs.length}});
  return NextResponse.json({ok:true,added:docs.length},{status:201});
 } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Gagal menambahkan stok. Periksa kunci enkripsi."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
