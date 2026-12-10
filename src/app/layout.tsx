import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FAJAR STORE | Digital Marketplace",
  description: "Your trusted destination for digital products and services.",
  applicationName: "FAJAR STORE"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
