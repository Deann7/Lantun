"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import { MotionConfig } from "motion/react";
import { type AbstractIntlMessages, NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { KIKI_VOICE } from "@/content";
import { DataStoreProvider } from "@/core/data";
import { TtsProvider } from "@/core/tts";
import { SettingsSync } from "@/features/settings";
import { AutoSync } from "@/features/therapist/components/auto-sync";
import { RemoteVoiceLoader } from "@/features/training";
import type { Locale } from "@/i18n/config";

export function Providers({
  children,
  locale,
  messages,
}: {
  children: ReactNode;
  locale: Locale;
  messages: AbstractIntlMessages;
}) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Jakarta">
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
          reloadOnOnline={false}
        >
          <TooltipProvider>
            <MotionConfig reducedMotion="user">
              <DataStoreProvider>
                <TtsProvider voice={KIKI_VOICE}>
                  <RemoteVoiceLoader />
                  <SettingsSync />
                  <AutoSync />
                  {children}
                  <Toaster position="top-center" />
                </TtsProvider>
              </DataStoreProvider>
            </MotionConfig>
          </TooltipProvider>
        </SerwistProvider>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
