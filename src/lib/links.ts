// フッタリンク(F-10)。進化のさせ方=操作説明・設計図はアーティファクト(要共有リンク)。

export interface FooterLink {
  label: string;
  href: string;
}

export const FOOTER_LINKS: readonly FooterLink[] = [
  {
    label: "MIT License",
    href: "https://github.com/twill3c/shinka-lander/blob/main/LICENSE",
  },
  { label: "GitHub", href: "https://github.com/twill3c/shinka-lander" },
  {
    label: "shinka-lander の進化のさせ方",
    href: "https://claude.ai/code/artifact/d6db6aec-192a-406d-b961-b710b817674f",
  },
  {
    label: "shinka-lander 設計図",
    href: "https://claude.ai/code/artifact/d0fc0000-b0d1-47d7-bcc3-93e58502a61a",
  },
  { label: "App Menu", href: "https://app-menu-amber.vercel.app" },
] as const;
