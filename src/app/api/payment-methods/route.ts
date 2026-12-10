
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

    return new NextResponse(
      new Uint8Array(payment.proof.data),
      {
        headers: {
          "Content-Type":
            payment.proof.mimeType || "application/octet-stream",
          "Content-Disposition":
            'inline; filename="payment-proof"',
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff"
        }
      }
    );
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
