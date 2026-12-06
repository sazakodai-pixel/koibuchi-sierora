import type { Metadata } from "next";
import { Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import "./globals.css";

// 日本語フォントはファイルが大きいので先読みはせず、必要な文字の分だけ読み込ませる
const serif = Noto_Serif_JP({
  variable: "--font-serif-jp",
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

const sans = Noto_Sans_JP({
  variable: "--font-sans-jp",
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

const SITE_URL = process.env.SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "恋渕SIerオラ｜SIer営業のための朝刊",
    template: "%s｜恋渕SIerオラ",
  },
  description:
    "恋渕シャオラによるニュースサイト。インフラからアプリ、生成AI、セキュリティ、業界動向まで、SIer営業が商談で使えるITニュースを毎朝7時にまとめます。",
  openGraph: {
    title: "恋渕SIerオラ｜SIer営業のための朝刊",
    description: "東京に帰りたい。SIer営業が商談で使えるITニュースを毎朝7時に。",
    siteName: "恋渕SIerオラ",
    locale: "ja_JP",
    type: "website",
  },
  twitter: { card: "summary" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
