import Link from "next/link";
import { notFound } from "next/navigation";

import { ObligationForm } from "@/features/obligations/form";
import { createObligationAction } from "@/features/obligations/actions";
import { isLocale } from "@/i18n";

type Props = { params: Promise<{ locale: string }> };

export default async function NewObligationPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const isEs = locale === "es";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href={`/${locale}`} className="back-link">{isEs ? "Volver al registro" : "Back to register"}</Link>
      <h1 className="page-title">
        {isEs ? "Nueva obligación" : "New obligation"}
      </h1>
      <ObligationForm
        locale={locale}
        onSubmit={async (data) => {
          "use server";
          return createObligationAction(locale, {
            ...data,
            description: data.description || undefined,
          });
        }}
      />
    </div>
  );
}
