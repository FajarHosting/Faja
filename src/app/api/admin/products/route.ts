import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Product, AuditLog } from "@/models";
import { requireAdmin } from "@/lib/security";
import { productSchema } from "@/lib/validation";
function slugify(s: string) { return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
export async function GET() {
 try { await requireAdmin(); await connectDB(); const products = await Product.find().sort({ createdAt: -1 }).lean(); return NextResponse.json({ products: products.map(p=>({...p,id:String(p._id)})) }); }
 catch(e) { return NextResponse.json({ error: e instanceof Error && e.message==="UNAUTHORIZED" ? "Unauthorized" : "Gagal memuat produk." }, { status: e instanceof Error && e.message==="UNAUTHORIZED" ? 401 : 503 }); }
}
export async function POST(req: NextRequest) {
 try {
  const admin = await requireAdmin(); const parsed = productSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Data produk tidak valid.", details: parsed.error.flatten() }, { status: 400 });
  await connectDB(); const base = slugify(parsed.data.name); const slug = `${base}-${Date.now().toString(36)}`;
  const product = await Product.create({ ...parsed.data, slug });
  await AuditLog.create({ actor: admin._id, actorRole: "ADMIN", action: "PRODUCT_CREATED", targetType: "Product", targetId: String(product._id) });
  return NextResponse.json({ product: { id: String(product._id), ...parsed.data, slug } }, { status: 201 });
 } catch(e) { return NextResponse.json({ error: e instanceof Error && e.message==="UNAUTHORIZED" ? "Unauthorized" : "Gagal menyimpan produk." }, { status: e instanceof Error && e.message==="UNAUTHORIZED" ? 401 : 500 }); }
}
