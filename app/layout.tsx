import type { Metadata } from "next";
import { Suspense } from "react";
import { Manrope } from "next/font/google";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import AntdProvider from "@/components/layout/AntdProvider";
import "./globals.css";
import { Providers } from "./providers";
import Loader from "@/components/ui/Loader";
import ServiceWorkerRegister from "@/components/shared/ServiceWorkerRegister";
import MobileInstallGate from "@/components/shared/MobileInstallGate";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const APP_NAME = "Upclass";
const APP_TITLE = "Upclass — School Management System";
const APP_DESCRIPTION =
  "School management platform — students, teachers, classes, exams, attendance, fees and more.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:5000",
  ),
  title: {
    default: APP_TITLE,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    images: [
      {
        url: "/og-banner.png",
        width: 2400,
        height: 1260,
        alt: APP_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    images: ["/og-banner.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegister />
        <Suspense fallback={<Loader />}>
          <Providers>
            <AntdRegistry>
              <AntdProvider>
                {children}
                {/* <MobileInstallGate />/ */}
              </AntdProvider>
            </AntdRegistry>
          </Providers>
        </Suspense>
      </body>
    </html>
  );
}
