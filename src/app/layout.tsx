import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ConditionalSidebar } from "@/components/ConditionalSidebar";
import { createServerClient } from "@/lib/supabaseServer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Unit economics dashboard",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head />
      <body className="flex min-h-full bg-[#FCFDFD] text-[14px]">
        <ConditionalSidebar userEmail={null} />
        <main className="flex-1 overflow-x-hidden min-h-screen pt-4 pb-12 px-2 sm:px-6 lg:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}
