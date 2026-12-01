import type { ObligationType } from "@/lib/types";

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export type Dictionary = {
  app: { title: string; subtitle: string };
  nav: { dashboard: string };
  locale: { label: string; es: string; en: string };
  obligationType: Record<ObligationType, string>;
  status: {
    pending: string;
    in_progress: string;
    submitted: string;
    done: string;
  };
};

const dictionaries: Record<Locale, Dictionary> = {
  es: {
    app: {
      title: "Compliance Obligations Tracker",
      subtitle: "Gestiona vencimientos, responsables y documentos de respaldo.",
    },
    nav: { dashboard: "Dashboard" },
    locale: { label: "Idioma", es: "Español", en: "English" },
    obligationType: {
      annual_report: "Informe anual",
      franchise_tax: "Impuesto de franquicia",
      boi_report: "Informe de beneficiarios finales",
      registered_agent_renewal: "Renovación de agente registrado",
    },
    status: {
      pending: "Pendiente",
      in_progress: "En progreso",
      submitted: "Enviado",
      done: "Completado",
    },
  },
  en: {
    app: {
      title: "Compliance Obligations Tracker",
      subtitle: "Manage deadlines, owners, and supporting documents.",
    },
    nav: { dashboard: "Dashboard" },
    locale: { label: "Language", es: "Español", en: "English" },
    obligationType: {
      annual_report: "Annual report",
      franchise_tax: "Franchise tax",
      boi_report: "Beneficial ownership report",
      registered_agent_renewal: "Registered agent renewal",
    },
    status: {
      pending: "Pending",
      in_progress: "In progress",
      submitted: "Submitted",
      done: "Done",
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
