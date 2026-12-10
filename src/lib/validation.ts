import { z } from "zod";
export const loginSchema = z.object({ identity: z.string().min(3).max(120), password: z.string().min(8).max(200) });
export const productSchema = z.object({
 name: z.string().trim().min(2).max(100), variants: z.array(z.object({ name: z.string().trim().min(1).max(80), duration: z.string().max(60).optional().default(""), price: z.number().int().min(1).max(100000000) })).min(1).max(30).optional().default([]), category: z.string().trim().min(2).max(50),
 description: z.string().max(2000).default(""), price: z.number().int().min(1).max(100000000),
 imageUrl: z.string().max(500).optional().default("").refine(v => !v || (v.startsWith("/") && !v.startsWith("//")), "Gunakan path gambar lokal di dalam public/"), active: z.boolean().default(true), featured: z.boolean().default(false)
});
export const checkoutSchema = z.object({
 customer: z.object({ name: z.string().trim().min(2).max(100), email: z.string().email().max(150), whatsapp: z.string().max(25).optional() }),
 items: z.array(z.object({ productId: z.string().regex(/^[a-f\d]{24}$/i), variantId: z.string().max(64).optional(), quantity: z.number().int().min(1).max(5) })).min(1).max(10),
 paymentMethod: z.enum(["QRIS","BANK_TRANSFER"]), deviceInfo: z.string().max(500).optional().default(""), referralCode: z.string().max(40).optional(), notes: z.string().max(500).optional(), acceptedTerms: z.literal(true)
});
