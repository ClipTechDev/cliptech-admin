"use client";

import type { ComponentType } from "react";

import type { ReportBlock, ReportBlockType } from "@/schemas/report";
import { ChartBlock } from "@/components/reports/blocks/chart-block";
import { ChartGridBlock } from "@/components/reports/blocks/chart-grid-block";
import { MetricsBlock } from "@/components/reports/blocks/metrics-block";
import { NotesBlock } from "@/components/reports/blocks/notes-block";
import { TableBlock } from "@/components/reports/blocks/table-block";

type BlockOf<T extends ReportBlockType> = Extract<ReportBlock, { type: T }>;

type BlockRenderers = {
  [T in ReportBlockType]: ComponentType<{ block: BlockOf<T> }>;
};

const renderers: BlockRenderers = {
  metrics: ({ block }) => <MetricsBlock metrics={block.metrics} />,
  table: ({ block }) => <TableBlock table={block.table} />,
  chart: ({ block }) => <ChartBlock chart={block.chart} title={block.title} />,
  chart_grid: ({ block }) => <ChartGridBlock charts={block.charts} />,
  notes: ({ block }) => <NotesBlock notes={block.notes} />,
};

export function ReportBlockView({ block }: { block: ReportBlock }) {
  const Renderer = renderers[block.type] as ComponentType<{ block: ReportBlock }> | undefined;
  if (!Renderer) return null;

  return (
    <section className={block.type === "chart" ? "min-w-0 space-y-3 break-inside-avoid" : "min-w-0 space-y-3"}>
      {(block.title || block.description) && (
        <div className="space-y-1">
          {block.title && <h3 className="text-sm font-semibold">{block.title}</h3>}
          {block.description && (
            <p className="text-muted-foreground max-w-3xl text-xs">{block.description}</p>
          )}
        </div>
      )}
      <Renderer block={block} />
    </section>
  );
}
