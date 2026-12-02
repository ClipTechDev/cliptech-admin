"use client";

import type { ReportChartPanel } from "@/schemas/report";
import { ChartBlock } from "@/components/reports/blocks/chart-block";

const PANEL_HEIGHT = 200;

export function ChartGridBlock({ charts }: { charts: ReportChartPanel[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
      {charts.map((panel) => (
        <div key={panel.key} className="min-w-0 space-y-2 rounded-lg border p-3 break-inside-avoid">
          <div className="space-y-0.5">
            <p className="text-sm font-medium">{panel.title}</p>
            {panel.description && <p className="text-muted-foreground text-xs">{panel.description}</p>}
          </div>
          <ChartBlock chart={panel.chart} title={panel.title} height={PANEL_HEIGHT} />
        </div>
      ))}
    </div>
  );
}
