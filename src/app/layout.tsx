import "./globals.css";

import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { Providers } from "./providers";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "Lantun",
  title: { default: "Lantun", template: "%s · Lantun" },
  description:
    "Lantun membantu Anda berlatih bicara kembali setelah stroke lewat lagu, irama, dan frasa sehari-hari.",
  appleWebApp: { capable: true, title: "Lantun", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2A541" },
    { media: "(prefers-color-scheme: dark)", color: "#1F1812" },
  ],
};

// Applies persisted display settings before first paint to avoid a text-size flash.
const initSettingsScript = `try{var s=JSON.parse(localStorage.getItem("lantun-settings")||"null"),v=s&&s.state;if(v){if(v.largeText)document.documentElement.dataset.text="large";if(v.tapHand)document.documentElement.dataset.hand=v.tapHand}}catch(e){}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className={nunito.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initSettingsScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers locale={locale} messages={messages}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
