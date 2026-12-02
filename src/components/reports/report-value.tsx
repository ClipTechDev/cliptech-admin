"use client";

import { ExternalLink } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatReportValue, NOT_AVAILABLE, toneClasses } from "@/lib/report-format";
import type { ReportValue } from "@/schemas/report";
import { useReportFormat } from "@/components/reports/report-context";

export function ReportValueView({ value, className }: { value: ReportValue; className?: string }) {
  const context = useReportFormat();

  if (!value.available) {
    return (
      <span className={cn("text-muted-foreground", className)} title={value.note || undefined}>
        {NOT_AVAILABLE}
      </span>
    );
  }

  if (value.kind === "link" && value.href) {
    return (
      <a
        href={value.href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn("inline-flex items-center gap-1 break-all text-primary underline-offset-4 hover:underline", className)}
      >
        {value.text || value.href}
        <ExternalLink className="size-3 shrink-0 print:hidden" />
      </a>
    );
  }

  if (value.kind === "status") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
          toneClasses[value.tone ?? "neutral"],
          className
        )}
      >
        {value.text}
      </span>
    );
  }

  return <span className={className}>{formatReportValue(value, context)}</span>;
}

export function ReportValueNote({ value }: { value: ReportValue }) {
  if (!value.note) return null;
  return <span className="text-muted-foreground text-xs">{value.note}</span>;
}
