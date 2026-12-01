import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Alert, Button, StatusBadge } from "@/components/ui";
import { getObligation } from "@/features/obligations/api";
import {
  attachDocumentAction,
  changeStatusAction,
  deleteObligationAction,
} from "@/features/obligations/actions";
import { getDictionary, isLocale } from "@/i18n";

type Props = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function ObligationDetailPage({ params, searchParams }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();

  const { error: actionError } = await searchParams;

  let obligation;
  try {
    obligation = await getObligation(id);
  } catch {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const STATUS_LABELS = dictionary.status;
  const isEs = locale === "es";
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const selfUrl = `/${locale}/obligations/${id}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Back */}
      <Link href={`/${locale}`} className="back-link">
        {isEs ? "Volver al registro" : "Back to register"}
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title">{obligation.title}</h1>
          <p className="mt-2 text-slate-600">
            {dictionary.obligationType[obligation.type]} · {isEs ? "Responsable" : "Owner"}: {obligation.owner}
          </p>
        </div>
        <StatusBadge status={obligation.status} label={STATUS_LABELS[obligation.status]} />
      </div>

      {actionError && <Alert variant="error">{actionError}</Alert>}

      {/* Fields */}
      <section className="surface space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-semibold">{isEs ? "Detalles" : "Details"}</h2>
        <dl className="space-y-4">
          <Field label={isEs ? "Vencimiento" : "Due date"} value={dateFormat.format(new Date(obligation.due_date))} />
          <Field label="Tax ID" value={obligation.company_tax_id_masked} />
          <Field
            label={isEs ? "¿Requiere documento?" : "Requires document?"}
            value={obligation.requires_document ? (isEs ? "Sí" : "Yes") : "No"}
          />
          {obligation.description && (
            <Field label={isEs ? "Descripción" : "Description"} value={obligation.description} />
          )}
        </dl>
        {obligation.is_overdue && (
          <Alert variant="error">
            {isEs ? "Esta obligación está vencida." : "This obligation is overdue."}
          </Alert>
        )}
      </section>

      {/* Document attachment */}
      {obligation.requires_document && !obligation.has_document && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-800 mb-3">
            {isEs
              ? "Se requiere un documento antes de enviar."
              : "A document is required before submitting."}
          </p>
          <form
            action={async () => {
              "use server";
              const result = await attachDocumentAction(locale, id);
              redirect(
                "error" in result
                  ? `${selfUrl}?error=${encodeURIComponent(result.error)}`
                  : selfUrl
              );
            }}
          >
            <Button type="submit" variant="secondary">
              {isEs ? "Adjuntar documento (mock)" : "Attach document (mock)"}
            </Button>
          </form>
        </section>
      )}
      {obligation.has_document && (
        <p className="surface p-5 text-sm font-medium text-teal-800">
          ✓ {isEs ? "Documento adjunto" : "Document attached"}
        </p>
      )}

      {/* Valid transitions */}
      {obligation.valid_transitions.length > 0 && (
        <section className="surface p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-semibold">
            {isEs ? "Cambiar estado" : "Change status"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {obligation.valid_transitions.map((target) => {
              const blocked = target === "submitted" && !obligation.can_submit;
              return (
                <form
                  key={target}
                  action={async () => {
                    "use server";
                    const result = await changeStatusAction(
                      locale, id, target, obligation.version
                    );
                    redirect(
                      "error" in result
                        ? `${selfUrl}?error=${encodeURIComponent(result.error)}`
                        : selfUrl
                    );
                  }}
                >
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={blocked}
                    title={
                      blocked
                        ? isEs
                          ? "Falta documento"
                          : "Document required"
                        : undefined
                    }
                  >
                    {STATUS_LABELS[target]}
                  </Button>
                </form>
              );
            })}
          </div>
        </section>
      )}

      {/* Audit trail */}
      {obligation.audit_events.length > 0 && (
        <section className="surface p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-semibold">
            {isEs ? "Historial" : "History"}
          </h2>
          <ol className="space-y-2">
            {obligation.audit_events.map((event, i) => (
              <li key={i} className="text-sm text-slate-600">
                <span className="font-medium">{STATUS_LABELS[event.from_status]}</span>
                {" → "}
                <span className="font-medium">{STATUS_LABELS[event.to_status]}</span>
                <span className="ml-2 text-slate-400 text-xs">
                  {new Date(event.changed_at).toLocaleString(locale)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Actions */}
      <div className="flex gap-3 border-t border-slate-200 pt-6">
        <Link
          href={`/${locale}/obligations/${id}/edit`}
          className="action-secondary"
        >
          {isEs ? "Editar" : "Edit"}
        </Link>
        <form
          action={async () => {
            "use server";
            await deleteObligationAction(locale, id);
          }}
        >
          <Button type="submit" variant="danger">
            {isEs ? "Eliminar" : "Delete"}
          </Button>
        </form>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 text-sm sm:grid-cols-[12rem_minmax(0,1fr)]">
      <dt className="font-medium text-slate-600">{label}</dt>
      <dd className="wrap-anywhere text-slate-900">{value}</dd>
    </div>
  );
}
