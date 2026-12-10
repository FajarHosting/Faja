import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Product, AccountInventory } from "@/models";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await connectDB();
    const products = await Product.find({ active: true }).sort({ featured: -1, sortOrder: 1, createdAt: -1 }).lean();
    const ids = products.map(p => p._id);
    const counts = await AccountInventory.aggregate([{ $match: { product: { $in: ids }, status: "AVAILABLE" } }, { $group: { _id: "$product", count: { $sum: 1 } } }]);
    const stock = new Map(counts.map(c => [String(c._id), c.count]));
    return NextResponse.json({ products: products.map(p => ({ id: String(p._id), name: p.name, slug: p.slug, category: p.category, description: p.description, price: p.price, imageUrl: p.imageUrl, featured: p.featured, stock: stock.get(String(p._id)) || 0 })) });
  } catch { return NextResponse.json({ error: "Katalog sedang tidak tersedia." }, { status: 503 }); }
}
