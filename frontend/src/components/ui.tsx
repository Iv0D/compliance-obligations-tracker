import type { ObligationStatus } from "@/lib/types";

export function Button({
  children,
  variant = "primary",
  disabled,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
}) {
  const base = "disabled:cursor-not-allowed disabled:opacity-50";
  const variants = {
    primary: "action-primary",
    secondary: "action-secondary",
    danger: "action-secondary action-danger",
  };
  return (
    <button disabled={disabled} className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

const STATUS_STYLES: Record<ObligationStatus, string> = {
  pending: "bg-slate-100 text-slate-700 ring-slate-200",
  in_progress: "bg-blue-50 text-blue-800 ring-blue-200",
  submitted: "bg-amber-50 text-amber-900 ring-amber-200",
  done: "bg-teal-50 text-teal-800 ring-teal-200",
};

export function StatusBadge({ status, label }: { status: ObligationStatus; label: string }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-sm leading-tight font-semibold ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

export function Alert({ children, variant = "error" }: { children: React.ReactNode; variant?: "error" | "info" }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    info: "border-blue-200 bg-blue-50 text-blue-800",
  };
  return (
    <div className={`rounded border px-4 py-3 text-sm ${styles[variant]}`}>{children}</div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />;
}
