import Link from "next/link";
import { notFound } from "next/navigation";

import { ObligationForm } from "@/features/obligations/form";
import { getObligation } from "@/features/obligations/api";
import { updateObligationAction } from "@/features/obligations/actions";
import { isLocale } from "@/i18n";

type Props = { params: Promise<{ locale: string; id: string }> };

export default async function EditObligationPage({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const isEs = locale === "es";

  let obligation;
  try {
    obligation = await getObligation(id);
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href={`/${locale}/obligations/${id}`} className="back-link">{isEs ? "Volver al detalle" : "Back to details"}</Link>
      <h1 className="page-title">
        {isEs ? "Editar obligación" : "Edit obligation"}
      </h1>
      <ObligationForm
        locale={locale}
        obligation={obligation}
        onSubmit={async (data) => {
          "use server";
          return updateObligationAction(locale, id, {
            ...data,
            description: data.description || undefined,
            version: obligation.version,
          });
        }}
      />
    </div>
  );
}
