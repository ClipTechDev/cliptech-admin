"use client";

import { Info } from "lucide-react";

import { isNumericKind } from "@/lib/report-format";
import type { ReportMetric } from "@/schemas/report";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ReportValueView } from "@/components/reports/report-value";

function MetricTile({ metric }: { metric: ReportMetric }) {
  return (
    <div className="bg-muted/30 min-w-0 rounded-lg border px-4 py-3 break-inside-avoid">
      <div className="text-muted-foreground flex items-center gap-1 text-xs font-medium">
        <span className="truncate">{metric.label}</span>
        {metric.definition && (
          <Tooltip>
            <TooltipTrigger
              render={<button type="button" aria-label={`About ${metric.label}`} className="shrink-0 print:hidden" />}
            >
              <Info className="size-3" />
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{metric.definition}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <p className="font-heading mt-1 text-2xl font-semibold tracking-tight tabular-nums">
        <ReportValueView value={metric.value} />
      </p>
      {metric.value.available && metric.value.note && (
        <p className="text-muted-foreground mt-0.5 text-xs">{metric.value.note}</p>
      )}
    </div>
  );
}

function MetricFact({ metric }: { metric: ReportMetric }) {
  return (
    <div className="min-w-0 break-inside-avoid border-b pb-2">
      <dt className="text-muted-foreground text-xs font-medium">{metric.label}</dt>
      <dd className="mt-1 text-sm font-medium break-words">
        <ReportValueView value={metric.value} />
        {metric.value.available && metric.value.note && (
          <span className="text-muted-foreground ml-1 text-xs font-normal">{metric.value.note}</span>
        )}
      </dd>
    </div>
  );
}

export function MetricsBlock({ metrics }: { metrics: ReportMetric[] }) {
  const tiles = metrics.filter((metric) => isNumericKind(metric.value.kind));
  const facts = metrics.filter((metric) => !isNumericKind(metric.value.kind));
  const tileView = tiles.length >= facts.length;

  if (!tileView) {
    return (
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
        {metrics.map((metric) => (
          <MetricFact key={metric.key} metric={metric} />
        ))}
      </dl>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-4">
        {tiles.map((metric) => (
          <MetricTile key={metric.key} metric={metric} />
        ))}
      </div>
      {facts.length > 0 && (
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
          {facts.map((metric) => (
            <MetricFact key={metric.key} metric={metric} />
          ))}
        </dl>
      )}
    </div>
  );
}
