import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Product, AccountInventory } from "@/models";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await connectDB();
    const products = await Product.find({ active: true }).sort({ featured: -1, sortOrder: 1, createdAt: -1 }).lean();
    const ids = products.map(p => p._id);
    const counts = await AccountInventory.aggregate([{ $match: { product: { $in: ids }, status: "AVAILABLE" } }, { $group: { _id: { product: "$product", variantId: "$variantId" }, count: { $sum: 1 } } }]);
    const stock = new Map(counts.map(c => [`${String(c._id.product)}:${c._id.variantId || "default"}`, c.count]));
    return NextResponse.json({ products: products.map(p => {
      const variants = (p.variants || []).filter(v => v.active !== false).map(v => ({ id: String(v._id), name: v.name, duration: v.duration || "", price: v.price, stock: stock.get(`${String(p._id)}:${String(v._id)}`) || 0 }));
      const legacyStock = stock.get(`${String(p._id)}:default`) || 0;
      return { id: String(p._id), name: p.name, slug: p.slug, category: p.category, description: p.description, price: p.price, imageUrl: p.imageUrl, featured: p.featured, stock: variants.length ? variants.reduce((sum,v)=>sum+v.stock,0) : legacyStock, variants };
    }) });
  } catch { return NextResponse.json({ error: "Katalog sedang tidak tersedia." }, { status: 503 }); }
}
