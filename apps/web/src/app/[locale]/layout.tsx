import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { fontVariables } from "@/styles/fonts";

import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata() {
  const t = await getTranslations("Meta");
  return {
    title: t("title"),
    description: t("description"),
    icons: { icon: [{ url: "/landing/favicon.svg", type: "image/svg+xml" }] },
  };
}

export default async function LocaleLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} dir={locale === "he" ? "rtl" : "ltr"} className={fontVariables}>
      <body className="mk-page min-h-screen antialiased">
        <div className="grain" aria-hidden="true" />
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
