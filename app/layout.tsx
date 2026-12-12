import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { ServiceWorkerRegister } from "@/components/pwa";
import { ToastProvider } from "@/components/toast";
export const metadata: Metadata = {
  title: "Demandly — Stock moves where demand lives",
  description: "A demand-driven distribution network connecting India's local brands and retailers.",
  applicationName: "Demandly",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Demandly" }
};
export const viewport: Viewport = { themeColor: "#0F766E", width: "device-width", initialScale: 1 };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" suppressHydrationWarning><body><Providers><ToastProvider>{children}<ServiceWorkerRegister /></ToastProvider></Providers></body></html>;
}
