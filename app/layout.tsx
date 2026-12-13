import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { ServiceWorkerRegister } from "@/components/pwa";
import { ToastProvider } from "@/components/toast";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500","600","700","800"], variable: "--font-poppins", display: "swap" });
export const metadata: Metadata = {
  title: "Demandly — Stock moves where demand lives",
  description: "A demand-driven distribution network connecting India's local brands and retailers.",
  applicationName: "Demandly",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Demandly" }
};
export const viewport: Viewport = { themeColor: "#0F766E", width: "device-width", initialScale: 1 };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning className={`${inter.variable} ${poppins.variable}`}><body><Providers><ToastProvider>{children}<ServiceWorkerRegister /></ToastProvider></Providers></body></html>;
}
