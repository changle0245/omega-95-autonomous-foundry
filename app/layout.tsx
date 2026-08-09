import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./views.css";
import "./extras.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://omega-95-autonomous-foundry.vercel.app"),
  title: { default: "OMEGA 9.5 · Autonomous Software Foundry", template: "%s · OMEGA 9.5" },
  description: "A production-shaped synthetic lab for multi-agent software delivery, policy enforcement, durable workflows, chaos recovery, and tamper-evident audit replay.",
  applicationName: "OMEGA 9.5",
  manifest: "/manifest.webmanifest",
  robots: { index: true, follow: true },
  openGraph: { title: "OMEGA 9.5 Autonomous Software Foundry", description: "Build, break, recover, verify — inside a safe synthetic control plane.", type: "website", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title: "OMEGA 9.5", description: "Autonomous software foundry and reliability lab." },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#080b10", colorScheme: "dark light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
