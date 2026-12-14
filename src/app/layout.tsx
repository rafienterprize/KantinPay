import type { Metadata, Viewport } from "next";
import { Fredoka, Balsamiq_Sans } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const balsamiqSans = Balsamiq_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-balsamiq",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "KantinPay",
  description:
    "Solusi pembayaran digital sekolah yang praktis, cepat, dan terintegrasi melalui website maupun WhatsApp.",
  icons: {
    icon: "/favicon-rounded.png?v=2",
    shortcut: "/favicon-rounded.png?v=2",
    apple: "/favicon-rounded.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${fredoka.variable} ${balsamiqSans.variable}`} suppressHydrationWarning>
      <head>
        {/* Preload 3D model for instant hero section rendering */}
        <link rel="preload" href="/models/apple_iphone_18_pro_black.glb" as="fetch" crossOrigin="anonymous" />
        {/* Preload hero background image */}
        <link rel="preload" href="/hero-sky-bg.jpg" as="image" />
        {/* Preload cloud SVGs for VantaCloudsBackground */}
        <link rel="preload" href="/clouds/cloud-1.svg" as="image" />
        <link rel="preload" href="/clouds/cloud-2.svg" as="image" />
        <link rel="preload" href="/clouds/cloud-3.svg" as="image" />
        <link rel="preload" href="/clouds/cloud-4.svg" as="image" />
        <link rel="preload" href="/clouds/cloud-5.svg" as="image" />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-slate-800 antialiased selection:bg-[#D6EFFF] selection:text-slate-900" suppressHydrationWarning>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
