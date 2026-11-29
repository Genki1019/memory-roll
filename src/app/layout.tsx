import type { Metadata, Viewport } from "next";
import { Klee_One, Zen_Maru_Gothic, Quicksand, Courier_Prime } from "next/font/google";
import "@/styles/tokens.css";
import "./globals.css";
import { EnvBanner } from "@/components/env/EnvBanner";
import { appEnv } from "@/lib/app-env";

const klee = Klee_One({ weight: ["400", "600"], subsets: ["latin"], preload: false, variable: "--ff-klee" });
const zenMaru = Zen_Maru_Gothic({ weight: ["500", "700"], subsets: ["latin"], preload: false, variable: "--ff-zen-maru" });
const quicksand = Quicksand({ subsets: ["latin"], variable: "--ff-quicksand" });
const courier = Courier_Prime({ weight: "400", subsets: ["latin"], variable: "--ff-courier" });

const fontVars = [klee, zenMaru, quicksand, courier]
  .map((f) => f.variable)
  .join(" ");

function titlePrefix() {
  const env = appEnv();
  return env ? `[${env.toUpperCase()}] ` : "";
}

export const metadata: Metadata = {
  title: { default: `${titlePrefix()}memory roll`, template: `${titlePrefix()}%s` },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#e9dfcf",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className={fontVars} data-skin="cheki" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <EnvBanner />
        {children}
      </body>
    </html>
  );
}
