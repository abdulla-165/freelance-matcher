import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tax Residency Sentinel | Global Indian Compliance",
  description: "AI-powered tax residency tracker for NRIs. Scan passport stamps and stay compliant.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
