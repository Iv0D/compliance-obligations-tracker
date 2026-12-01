import Link from "next/link";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/ui";
import { getDashboard, listObligations } from "@/features/obligations/api";
import { getDictionary, isLocale } from "@/i18n";
import type { ObligationStatus } from "@/lib/types";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
};

const STATUS_KEYS: ObligationStatus[] = ["pending", "in_progress", "submitted", "done"];

export default async function DashboardPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dictionary = getDictionary(locale);
  const isEs = locale === "es";
  const { status: rawStatus } = await searchParams;
  const statusFilter = STATUS_KEYS.find((status) => status === rawStatus);

  const [kpis, obligations] = await Promise.all([
    getDashboard(),
    listObligations(statusFilter),
  ]);
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const numberFormat = new Intl.NumberFormat(locale);
  const newUrl = `/${locale}/obligations/new`;
  const filters = [
    { value: undefined, label: isEs ? "Todas" : "All" },
    ...STATUS_KEYS.map((value) => ({ value, label: dictionary.status[value] })),
  ];
  const labels = isEs
    ? { title: "Obligación", type: "Tipo", status: "Estado", dueDate: "Vencimiento", owner: "Responsable" }
    : { title: "Obligation", type: "Type", status: "Status", dueDate: "Due date", owner: "Owner" };

  return (
    <div className="space-y-7">
      <div className="page-intro">
        <div>
          <h1>{isEs ? "Resumen de obligaciones" : "Obligations overview"}</h1>
          <p>{dictionary.app.subtitle}</p>
        </div>
        <Link href={newUrl} className="action-primary shrink-0">
          <span aria-hidden="true" className="text-xl leading-none">+</span>
          {isEs ? "Nueva obligación" : "New obligation"}
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label={isEs ? "Indicadores" : "Key metrics"}>
        <KpiCard label={isEs ? "Total de obligaciones" : "Total obligations"} value={numberFormat.format(kpis.total)} tone="navy" />
        <KpiCard label={isEs ? "Vencidas" : "Overdue"} value={numberFormat.format(kpis.overdue)} tone="red" />
        <KpiCard label={isEs ? "Próximos 7 días" : "Next 7 days"} value={numberFormat.format(kpis.upcoming)} tone="amber" />
        <KpiCard label={isEs ? "Completadas" : "Completed"} value={numberFormat.format(kpis.by_status.done ?? 0)} tone="teal" />
      </dl>

      <section className="surface overflow-hidden" aria-labelledby="register-heading">
        <div className="register-header">
          <h2 id="register-heading">{isEs ? "Registro de obligaciones" : "Obligations register"}</h2>
          <span className="text-sm font-medium text-slate-600">
            {numberFormat.format(obligations.length)} {isEs
              ? obligations.length === 1 ? "resultado" : "resultados"
              : obligations.length === 1 ? "result" : "results"}
          </span>
        </div>
        <nav className="status-filters" aria-label={isEs ? "Filtrar por estado" : "Filter by status"}>
          {filters.map(({ value, label }) => (
            <Link
              key={value ?? "all"}
              href={value ? `/${locale}?status=${value}` : `/${locale}`}
              aria-current={statusFilter === value ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        {obligations.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-semibold text-slate-900">
              {isEs ? "No hay obligaciones para mostrar" : "No obligations to show"}
            </p>
            <Link href={statusFilter ? `/${locale}` : newUrl} className="mt-2 inline-block text-sm font-semibold text-teal-800 underline underline-offset-4">
              {statusFilter
                ? isEs ? "Ver todas las obligaciones" : "View all obligations"
                : isEs ? "Crear una obligación" : "Create an obligation"}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="register-table" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  {Object.values(labels).map((label) => <th key={label} scope="col" role="columnheader">{label}</th>)}
                </tr>
              </thead>
              <tbody role="rowgroup">
                {obligations.map((obligation) => (
                  <tr key={obligation.id} role="row">
                    <th scope="row" role="rowheader">
                      <Link href={`/${locale}/obligations/${obligation.id}`}>
                        {obligation.title}
                      </Link>
                    </th>
                    <td role="cell"><span className="mobile-label" aria-hidden="true">{labels.type}</span>{dictionary.obligationType[obligation.type]}</td>
                    <td role="cell">
                      <span className="mobile-label" aria-hidden="true">{labels.status}</span>
                      <StatusBadge status={obligation.status} label={dictionary.status[obligation.status]} />
                    </td>
                    <td role="cell" className={obligation.is_overdue ? "due-overdue" : undefined}>
                      <span className="mobile-label" aria-hidden="true">{labels.dueDate}</span>
                      <time dateTime={obligation.due_date} className="block whitespace-nowrap font-medium">
                        {dateFormat.format(new Date(obligation.due_date))}
                      </time>
                      {obligation.is_overdue && (
                        <span className="text-sm">{isEs ? "Vencida" : "Overdue"}</span>
                      )}
                    </td>
                    <td role="cell"><span className="mobile-label" aria-hidden="true">{labels.owner}</span>{obligation.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({ label, value, tone }: {
  label: string;
  value: string;
  tone: "navy" | "red" | "amber" | "teal";
}) {
  return (
    <div className="metric surface" data-tone={tone}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
