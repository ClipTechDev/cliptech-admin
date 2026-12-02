"use client";

import * as React from "react";

import { formatAxisValue, formatCategory, formatReportDateTime, formatScalar } from "@/lib/report-format";
import type { ReportChart } from "@/schemas/report";
import { useReportFormat } from "@/components/reports/report-context";

const DEFAULT_HEIGHT = 260;
const PAD = { top: 16, right: 64, bottom: 32, left: 56 };
const MAX_BAR = 24;
const BAR_GAP = 2;
const RADIUS = 4;
const TICK_COUNTS = [4, 5, 3, 2];
const LABELLED_BARS = 8;
const LABEL_CLEARANCE = 12;
const MARKED_POINTS = 24;
const X_LABEL_SPACING = 56;
const SERIES_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

type Point = readonly [number, number];

type LineGeometry = {
  key: string;
  color: string;
  points: Point[];
  end: Point;
  endValue: number;
  labelled: boolean;
};

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = React.useRef<T>(null);
  const [width, setWidth] = React.useState(640);

  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.pow(10, Math.floor(Math.log10(value)));
  const fraction = value / exponent;
  const step = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return step * exponent;
}

function tickCount(max: number): number {
  return TICK_COUNTS.find((n) => niceMax(max / n) === max / n) ?? TICK_COUNTS[0];
}

function barPath(x: number, y: number, width: number, height: number): string {
  if (height <= 0) return "";
  const r = Math.min(RADIUS, width / 2, height);
  const bottom = y + height;
  return [
    `M${x},${bottom}`,
    `V${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `H${x + width - r}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `V${bottom}`,
    "Z",
  ].join(" ");
}

function timeOf(category: string): number {
  return new Date(category).getTime();
}

export function ChartBlock({
  chart,
  title,
  height = DEFAULT_HEIGHT,
}: {
  chart: ReportChart;
  title?: string;
  height?: number;
}) {
  const context = useReportFormat();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = React.useState<number | null>(null);

  const count = chart.categories.length;
  const plotWidth = Math.max(width - PAD.left - PAD.right, 40);
  const plotHeight = height - PAD.top - PAD.bottom;

  const maxValue = niceMax(
    Math.max(0, ...chart.series.flatMap((series) => series.values.map((value) => value ?? 0)))
  );
  const y = (value: number) => PAD.top + plotHeight - (value / maxValue) * plotHeight;

  const timed = chart.type === "line" && chart.x_kind === "datetime" && count > 1;
  const times = timed ? chart.categories.map(timeOf) : [];
  const start = timed ? Math.min(...times) : 0;
  const span = timed ? Math.max(...times) - start || 1 : 1;
  const atTime = (time: number) => PAD.left + ((time - start) / span) * plotWidth;

  const band = count > 0 ? plotWidth / count : plotWidth;
  const center = (index: number) => {
    if (timed) return atTime(times[index]);
    if (chart.type === "line" && count > 1) return PAD.left + (index / (count - 1)) * plotWidth;
    return PAD.left + band * index + band / 2;
  };

  const groupWidth = Math.min(band * 0.7, MAX_BAR * chart.series.length + BAR_GAP * (chart.series.length - 1));
  const barWidth = Math.max(
    1,
    (groupWidth - BAR_GAP * (chart.series.length - 1)) / Math.max(chart.series.length, 1)
  );

  const lines: LineGeometry[] = [];
  if (chart.type === "line") {
    const placedLabels: number[] = [];
    chart.series.forEach((series, seriesIndex) => {
      const points = series.values
        .map((value, index) => (value === null ? null : ([center(index), y(value)] as const)))
        .filter((point): point is Point => point !== null);
      if (points.length === 0) return;
      const end = points[points.length - 1];
      const labelled = placedLabels.every((placed) => Math.abs(placed - end[1]) >= LABEL_CLEARANCE);
      if (labelled) placedLabels.push(end[1]);
      lines.push({
        key: series.key,
        color: SERIES_COLORS[seriesIndex % SERIES_COLORS.length],
        points,
        end,
        endValue: series.values.filter((v): v is number => v !== null).at(-1) ?? 0,
        labelled,
      });
    });
  }

  const highlights = (chart.highlights ?? [])
    .map((highlight) => {
      if (timed) {
        const from = atTime(timeOf(highlight.from));
        const to = atTime(timeOf(highlight.to));
        return { ...highlight, x: Math.min(from, to), width: Math.max(Math.abs(to - from), 2) };
      }
      const from = chart.categories.indexOf(highlight.from);
      const to = chart.categories.indexOf(highlight.to);
      if (from < 0 || to < 0) return null;
      const left = center(Math.min(from, to)) - (chart.type === "bar" ? band / 2 : 0);
      const right = center(Math.max(from, to)) + (chart.type === "bar" ? band / 2 : 0);
      return { ...highlight, x: left, width: Math.max(right - left, 2) };
    })
    .filter((highlight) => highlight !== null);

  const xLabels: number[] = [];
  for (let index = 0; index < count; index++) {
    const previous = xLabels.at(-1);
    if (previous === undefined || center(index) - center(previous) >= X_LABEL_SPACING) {
      xLabels.push(index);
    } else if (index === count - 1 && xLabels.length > 1) {
      xLabels[xLabels.length - 1] = index;
    }
  }

  const tickTotal = tickCount(maxValue);
  const ticks = Array.from({ length: tickTotal + 1 }, (_, i) => (maxValue / tickTotal) * i);
  const marked = chart.type === "line" && count <= MARKED_POINTS;

  function onMove(event: React.MouseEvent<SVGRectElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < count; i++) {
      const distance = Math.abs(center(i) - PAD.left - x);
      if (distance < best) {
        best = distance;
        nearest = i;
      }
    }
    setHover(nearest);
  }

  function categoryLabel(index: number, full = false): string {
    const category = chart.categories[index];
    if (chart.x_kind === "datetime" && full) return formatReportDateTime(category, context.timezone);
    return formatCategory(chart.x_kind, category, context.timezone);
  }

  const summary = `${title ?? "Chart"}: ${chart.series.map((s) => s.label).join(", ")} across ${count} ${
    chart.x_kind === "date" ? "days" : chart.x_kind === "datetime" ? "readings" : "categories"
  }.`;

  return (
    <figure className="space-y-3 break-inside-avoid">
      {chart.series.length > 1 && (
        <figcaption className="flex flex-wrap gap-4 text-xs">
          {chart.series.map((series, index) => (
            <span key={series.key} className="text-muted-foreground inline-flex items-center gap-1.5">
              <span
                className="inline-block w-4 rounded-full"
                style={{ background: SERIES_COLORS[index % SERIES_COLORS.length], height: chart.type === "bar" ? 8 : 2 }}
              />
              {series.label}
            </span>
          ))}
        </figcaption>
      )}

      <div ref={ref} className="relative w-full">
        <svg width={width} height={height} role="img" aria-label={summary} className="block overflow-visible">
          {highlights.map((highlight, index) => (
            <g key={index}>
              <rect
                x={highlight.x}
                y={PAD.top}
                width={highlight.width}
                height={plotHeight}
                fill="var(--muted-foreground)"
                opacity={0.12}
              />
              {highlight.label && (
                <text
                  x={highlight.x + highlight.width / 2}
                  y={PAD.top - 4}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[10px] font-medium"
                >
                  {highlight.label}
                </text>
              )}
            </g>
          ))}

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={PAD.left + plotWidth}
                y1={y(tick)}
                y2={y(tick)}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[10px] tabular-nums"
              >
                {formatAxisValue(chart.y_kind, tick, context)}
              </text>
            </g>
          ))}

          {xLabels.map((index) => (
            <text
              key={chart.categories[index]}
              x={center(index)}
              y={PAD.top + plotHeight + 18}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px] tabular-nums"
            >
              {categoryLabel(index)}
            </text>
          ))}

          {chart.type === "bar" &&
            chart.series.map((series, seriesIndex) =>
              series.values.map((value, index) => {
                if (value === null) return null;
                const x = center(index) - groupWidth / 2 + seriesIndex * (barWidth + BAR_GAP);
                const top = y(value);
                return (
                  <g key={`${series.key}-${index}`}>
                    <path
                      d={barPath(x, top, barWidth, PAD.top + plotHeight - top)}
                      fill={SERIES_COLORS[seriesIndex % SERIES_COLORS.length]}
                      opacity={hover === null || hover === index ? 1 : 0.45}
                    />
                    {count <= LABELLED_BARS && (
                      <text
                        x={x + barWidth / 2}
                        y={top - 6}
                        textAnchor="middle"
                        className="fill-foreground text-[10px] font-medium tabular-nums"
                      >
                        {formatAxisValue(chart.y_kind, value, context)}
                      </text>
                    )}
                  </g>
                );
              })
            )}

          {chart.type === "line" &&
            lines.map((line) => (
              <g key={line.key}>
                <polyline
                  points={line.points.map(([px, py]) => `${px},${py}`).join(" ")}
                  fill="none"
                  stroke="var(--background)"
                  strokeWidth={6}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <polyline
                  points={line.points.map(([px, py]) => `${px},${py}`).join(" ")}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {(marked || line.points.length === 1) &&
                  line.points.map(([px, py], index) => (
                    <circle
                      key={index}
                      cx={px}
                      cy={py}
                      r={4}
                      fill={line.color}
                      stroke="var(--background)"
                      strokeWidth={2}
                    />
                  ))}
                {line.labelled && (
                  <text
                    x={line.end[0] + 8}
                    y={line.end[1]}
                    dy="0.32em"
                    className="fill-foreground text-[10px] font-medium tabular-nums"
                  >
                    {formatAxisValue(chart.y_kind, line.endValue, context)}
                  </text>
                )}
              </g>
            ))}

          {hover !== null && chart.type === "line" && (
            <g className="print:hidden">
              <line
                x1={center(hover)}
                x2={center(hover)}
                y1={PAD.top}
                y2={PAD.top + plotHeight}
                stroke="var(--muted-foreground)"
                strokeWidth={1}
              />
              {chart.series.map((series, seriesIndex) => {
                const value = series.values[hover];
                if (value === null || value === undefined) return null;
                return (
                  <circle
                    key={series.key}
                    cx={center(hover)}
                    cy={y(value)}
                    r={5}
                    fill={SERIES_COLORS[seriesIndex % SERIES_COLORS.length]}
                    stroke="var(--background)"
                    strokeWidth={2}
                  />
                );
              })}
            </g>
          )}

          <rect
            x={PAD.left}
            y={PAD.top}
            width={plotWidth}
            height={plotHeight}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          />
        </svg>

        {hover !== null && (
          <div
            className="bg-popover text-popover-foreground pointer-events-none absolute top-2 z-10 min-w-36 rounded-md border px-3 py-2 text-xs shadow-md print:hidden"
            style={{
              left: Math.min(Math.max(center(hover) - 72, 0), Math.max(width - 180, 0)),
            }}
          >
            <p className="mb-1 font-medium">{categoryLabel(hover, true)}</p>
            {chart.series.map((series, seriesIndex) => {
              const value = series.values[hover];
              return (
                <p key={series.key} className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground inline-flex items-center gap-1.5">
                    <span
                      className="inline-block size-2 rounded-full"
                      style={{ background: SERIES_COLORS[seriesIndex % SERIES_COLORS.length] }}
                    />
                    {series.label}
                  </span>
                  <span className="font-medium tabular-nums">
                    {value === null || value === undefined ? "N.A." : formatScalar(chart.y_kind, value, context)}
                  </span>
                </p>
              );
            })}
          </div>
        )}
      </div>
    </figure>
  );
}
