import type { Metadata, Viewport } from "next";
import { Geist_Mono, Google_Sans } from "next/font/google";
import "./globals.css";
import { PrefsProvider } from "@/lib/prefs";
import { QueryProvider } from "@/lib/query-provider";

const uiSans = Google_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-ui-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AUVP UI — Seu painel financeiro inteligente",
  description: "Interface moderna para visualizar, categorizar e simular suas finanças conectadas ao AUVP Financeiro via MCP.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0b0c",
};

/** Runs before React hydration so there's zero flash of wrong theme/dark mode. */
const THEME_INIT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem('auvp_ui_prefs_v1')||'{}');var t=p.theme||'blue';var m=(p.look||1)<2?'dark':(p.mode||'dark');document.documentElement.setAttribute('data-theme',t);var dk=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',dk);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning data-theme="blue" className={`${uiSans.variable} ${geistMono.variable} dark h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-bg text-fg font-sans selection:bg-primary/20">
        <PrefsProvider>
          <QueryProvider>{children}</QueryProvider>
        </PrefsProvider>
      </body>
    </html>
  );
}
