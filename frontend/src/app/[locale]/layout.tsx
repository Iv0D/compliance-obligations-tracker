import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import "../globals.css";
import { getDictionary, isLocale } from "@/i18n";
import { I18nProvider, LocaleSwitcher } from "@/i18n/provider";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    return { title: "Compliance Obligations Tracker" };
  }
  const dictionary = getDictionary(locale);
  return { title: dictionary.app.title };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);

  return (
    <html lang={locale}>
      <body>
        <I18nProvider locale={locale} dictionary={dictionary}>
          <header className="workspace-header">
            <div className="workspace-width workspace-header-inner">
              <Link href={`/${locale}`} className="workspace-brand">
                <span className="brand-mark" aria-hidden="true"><span /></span>
                <span>{dictionary.app.title}</span>
              </Link>
              <LocaleSwitcher />
            </div>
          </header>
          <main className="workspace-width workspace-main">{children}</main>
        </I18nProvider>
      </body>
    </html>
  );
}
