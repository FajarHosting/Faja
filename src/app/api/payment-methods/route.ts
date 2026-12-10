import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { PaymentMethod } from "@/models";

export async function GET() {
  try {
    await connectDB();

    let qris = await PaymentMethod.findOne({ code: "QRIS" });

    if (!qris) {
      qris = await PaymentMethod.create({
        code: "QRIS",
        enabled: true,
        label: "QRIS",
        instructions:
          "Scan QRIS FAJAR STORE. Simpan bukti pembayaran untuk diverifikasi admin.",
        isDefault: true,
        expirationMinutes: 60
      });
    }

    const methods = await PaymentMethod.find({ enabled: true })
      .select(
        "code label instructions bankName accountNumber isDefault expirationMinutes"
      )
      .lean();

    return NextResponse.json({ methods });
  } catch {
    return NextResponse.json(
      { error: "Metode pembayaran belum tersedia." },
      { status: 503 }
    );
  }
}
