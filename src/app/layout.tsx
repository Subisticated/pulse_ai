import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Pulse AI — Autonomous Monitoring Agent",
  description:
    "Enterprise-grade AI-powered API monitoring with autonomous incident detection, root cause analysis, and self-healing remediation. Built for Hackathon judges.",
  keywords: ["AI monitoring", "autonomous agent", "incident detection", "RCA", "observability"],
  openGraph: {
    title: "Pulse AI — Autonomous Monitoring Agent",
    description: "Real-time AI agent that detects, investigates, and resolves incidents autonomously.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased bg-[#09090b]`} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
