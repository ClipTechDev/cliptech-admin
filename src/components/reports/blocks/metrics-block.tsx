"use client";

import type { ReportMetric } from "@/schemas/report";
import { ReportValueNote, ReportValueView } from "@/components/reports/report-value";

export function MetricsBlock({ metrics }: { metrics: ReportMetric[] }) {
  const withDefinitions = metrics.some((metric) => metric.definition);

  if (!withDefinitions) {
    return (
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
        {metrics.map((metric) => (
          <div key={metric.key} className="min-w-0 break-inside-avoid border-b pb-2">
            <dt className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
              {metric.label}
            </dt>
            <dd className="mt-1 text-sm font-medium break-words">
              <ReportValueView value={metric.value} />
              {metric.value.note && metric.value.available && (
                <span className="text-muted-foreground ml-1 text-xs font-normal">{metric.value.note}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/60 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">Metric</th>
            <th className="px-3 py-2 text-right font-medium">Result</th>
            <th className="px-3 py-2 font-medium">Definition / note</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((metric) => (
            <tr key={metric.key} className="border-t align-top break-inside-avoid">
              <td className="px-3 py-2 font-medium">{metric.label}</td>
              <td className="px-3 py-2 text-right text-base font-semibold whitespace-nowrap tabular-nums">
                <ReportValueView value={metric.value} />
              </td>
              <td className="text-muted-foreground px-3 py-2 text-xs">
                <div className="space-y-1">
                  {metric.definition && <p>{metric.definition}</p>}
                  <ReportValueNote value={metric.value} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
