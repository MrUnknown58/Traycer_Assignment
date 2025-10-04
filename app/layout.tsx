import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Traycer Modern - AI Planning Layer for Code Generation",
  description: "A modern, intelligent planning layer that sits on top of AI coding agents, providing context-aware code generation with user control and visibility.",
  keywords: ["AI", "code generation", "planning layer", "developer tools", "LLM", "code assistant"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}
