import type { ReportTone, ReportValue, ReportValueKind } from "@/schemas/report";

export const NOT_AVAILABLE = "N.A.";

export type ReportFormatContext = {
  currency: string;
  timezone: string;
};

function formatNumberValue(value: number): string {
  const fraction = Math.abs(value) < 10 && !Number.isInteger(value) ? 2 : 0;
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: fraction }).format(value);
}

function formatCurrencyValue(value: number, currency: string): string {
  const fraction = Math.abs(value) > 0 && Math.abs(value) < 1 ? 4 : 2;
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: fraction,
  }).format(value);
}

function formatPercentValue(value: number): string {
  const fraction = Math.abs(value) < 10 ? 1 : 0;
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: fraction }).format(value)}%`;
}

function parseDateOnly(text: string): Date | null {
  const [year, month, day] = text.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatReportDate(text: string): string {
  const date = parseDateOnly(text);
  if (!date) return text;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatReportDateTime(text: string, timezone: string): string {
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
    timeZoneName: "short",
  });
}

export function formatScalar(
  kind: ReportValueKind,
  value: number,
  context: ReportFormatContext
): string {
  switch (kind) {
    case "currency":
      return formatCurrencyValue(value, context.currency);
    case "percent":
      return formatPercentValue(value);
    default:
      return formatNumberValue(value);
  }
}

export function formatAxisValue(kind: ReportValueKind, value: number, context: ReportFormatContext): string {
  if (kind === "currency" || kind === "percent") return formatScalar(kind, value, context);
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatCategory(kind: ReportValueKind, category: string, timezone = "UTC"): string {
  if (kind === "datetime") {
    const date = new Date(category);
    if (Number.isNaN(date.getTime())) return category;
    return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", timeZone: timezone });
  }
  if (kind !== "date") return category;
  const date = parseDateOnly(category);
  if (!date) return category;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });
}

export function formatReportValue(value: ReportValue, context: ReportFormatContext): string {
  if (!value.available) return NOT_AVAILABLE;

  switch (value.kind) {
    case "number":
    case "currency":
    case "percent":
      return value.number === undefined ? NOT_AVAILABLE : formatScalar(value.kind, value.number, context);
    case "date":
      return value.text ? formatReportDate(value.text) : NOT_AVAILABLE;
    case "datetime":
      return value.text ? formatReportDateTime(value.text, context.timezone) : NOT_AVAILABLE;
    default:
      return value.text ?? NOT_AVAILABLE;
  }
}

export function isNumericKind(kind: ReportValueKind): boolean {
  return kind === "number" || kind === "currency" || kind === "percent";
}

export const toneClasses: Record<ReportTone, string> = {
  positive: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  negative: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  neutral: "border-border bg-muted text-foreground",
};
