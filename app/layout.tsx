import "@fontsource-variable/inter";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { APP_PRODUCT } from "@/lib/product";
import { AreaTheme } from "@/components/AreaTheme";

export const metadata: Metadata = {
  title: `${APP_PRODUCT.name} — Football Video Analysis`,
  description: APP_PRODUCT.description,
  applicationName: APP_PRODUCT.name,
  manifest: "/manifest.webmanifest",
  icons: { icon: APP_PRODUCT.iconPath },
  appleWebApp: { capable: true, title: APP_PRODUCT.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0d1112", colorScheme: "dark" };

const productAreas: Partial<Record<typeof APP_PRODUCT.variant, string>> = {
  tactidraw: "opponent-teams",
  gameplan: "opponent-teams",
  "written-report": "opponent-teams",
  "individual-written-report": "opponent-players",
  "opponent-player-video-analysis": "opponent-players",
  "game-review": "our-team",
  "our-player-performance-report": "our-players",
  "our-player-video-analysis": "our-players",
  "collective-training-video-analysis": "training",
  "individual-training-video-analysis": "training",
  "training-exercises": "training",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt" data-area={productAreas[APP_PRODUCT.variant]}>
      <body><AreaTheme variant={APP_PRODUCT.variant} />{children}</body>
    </html>
  );
}
