import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "shinka-lander — 進化する着陸船",
  description:
    "着陸船の推力スケジュールを遺伝的アルゴリズムで進化させ、墜落の群れが世代を重ねて軟着陸を覚えていく様子を全機の飛行アニメーションで見せる教材アプリ",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
