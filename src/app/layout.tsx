import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title: "FAJAR STORE | Premium Digital Commerce",
 description: "Temukan akses digital premium dengan proses checkout dan verifikasi pembayaran yang jelas.",
 applicationName: "FAJAR STORE",
 robots: { index: true, follow: true }
};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="id"><body>{children}</body></html>;
}
