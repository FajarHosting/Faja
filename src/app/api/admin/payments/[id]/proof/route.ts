import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Payment } from "@/models";
import { requireAdmin } from "@/lib/security";

export const runtime = "nodejs";

type PaymentProof = {
  proof?: {
    data?: Uint8Array;
    mimeType?: string;
    originalName?: string;
  };
};

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await ctx.params;
    await connectDB();

    const payment = await Payment.findById(id)
      .select("+proof.data")
      .lean() as unknown as PaymentProof | null;

    if (!payment?.proof?.data) {
      return NextResponse.json(
        { error: "Bukti tidak ditemukan." },
        { status: 404 }
      );
    }

    // Mongoose may return a Buffer, Uint8Array, or BSON Binary after lean().
    // Normalize all supported representations before sending the file.
    const raw = payment.proof.data as unknown;
    let bytes: Buffer;
    if (Buffer.isBuffer(raw)) {
      bytes = raw;
    } else if (raw instanceof Uint8Array) {
      bytes = Buffer.from(raw);
    } else if (raw && typeof raw === "object" && "buffer" in raw) {
      const value = (raw as { buffer?: unknown }).buffer;
      if (value instanceof Uint8Array) bytes = Buffer.from(value);
      else return NextResponse.json({ error: "Format data bukti tidak valid." }, { status: 500 });
    } else {
      return NextResponse.json({ error: "Format data bukti tidak valid." }, { status: 500 });
    }

    if (!bytes.length) {
      return NextResponse.json({ error: "File bukti kosong." }, { status: 404 });
    }

    const mimeType = ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(payment.proof.mimeType || "")
      ? payment.proof.mimeType as string
      : "application/octet-stream";

    // Copy into a fresh Uint8Array backed by a plain ArrayBuffer.
    // This avoids the Buffer<ArrayBufferLike> vs BodyInit type mismatch.
    const responseBody = new Uint8Array(bytes.length);
    responseBody.set(bytes);

    return new NextResponse(responseBody.buffer, {
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(bytes.length),
        "Content-Disposition": 'inline; filename="payment-proof"',
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (e) {
    const unauthorized =
      e instanceof Error && e.message === "UNAUTHORIZED";

    return NextResponse.json(
      {
        error: unauthorized
          ? "Unauthorized"
          : "Gagal membuka bukti."
      },
      { status: unauthorized ? 401 : 500 }
    );
  }
}
