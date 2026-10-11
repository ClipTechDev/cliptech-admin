"use client";

import * as React from "react";
import { format } from "date-fns";

import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import type { ViewLog } from "@/schemas/submission";

const HEIGHT = 340;
const PAD = { top: 16, right: 20, bottom: 40, left: 56 };
const MAX_DOTS = 150;

export type ChartMode = "total" | "gained";
export type SeriesKey = "raw" | "eligible" | "payable";

export type ChartReading = {
  log: ViewLog;
  time: number;
  gained: Record<SeriesKey, number>;
  earnedDelta: number;
};

export const SERIES: { key: SeriesKey; name: string; color: string }[] = [
  { key: "raw", name: "Raw views", color: "var(--chart-1)" },
  { key: "eligible", name: "Eligible views", color: "var(--chart-4)" },
  { key: "payable", name: "Payable views", color: "var(--chart-2)" },
];

const TOTAL: Record<SeriesKey, (log: ViewLog) => number> = {
  raw: (log) => log.raw_views,
  eligible: (log) => log.eligible_views,
  payable: (log) => log.payable_views,
};

export function ViewLogChart({
  readings,
  failures,
  mode,
  visible,
  startingViews,
}: {
  readings: ChartReading[];
  failures: ViewLog[];
  mode: ChartMode;
  visible: SeriesKey[];
  startingViews: number | null;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(720);
  const [active, setActive] = React.useState<number | null>(null);

  React.useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const lines = SERIES.filter((line) => visible.includes(line.key));

  if (readings.length === 0 || lines.length === 0) {
    return (
      <p className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
        {lines.length === 0
          ? "Turn on at least one series to see the chart."
          : failures.length > 0
            ? "Every reading in this range failed to fetch - see the table below."
            : "No readings in this range."}
      </p>
    );
  }

  const valueOf = (reading: ChartReading, key: SeriesKey) =>
    mode === "total" ? TOTAL[key](reading.log) : reading.gained[key];

  const plotWidth = Math.max(width - PAD.left - PAD.right, 10);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;

  const times = [...readings.map((reading) => reading.time), ...failures.map((log) => +new Date(log.tracked_at))];
  const minX = Math.min(...times);
  const maxX = Math.max(...times);

  const values = readings.flatMap((reading) => lines.map((line) => valueOf(reading, line.key)));
  const start = mode === "total" && visible.includes("raw") ? startingViews : null;
  const dataMin = Math.min(...values, ...(start !== null ? [start] : []));
  const dataMax = Math.max(...values, ...(start !== null ? [start] : []), 1);
  const ticks = niceTicks(mode === "gained" ? Math.min(0, dataMin) : dataMin, dataMax, 5);
  const minY = ticks[0];
  const maxY = ticks[ticks.length - 1];

  const x = (time: number) =>
    PAD.left + (maxX === minX ? plotWidth / 2 : ((time - minX) / (maxX - minX)) * plotWidth);
  const y = (value: number) =>
    PAD.top + plotHeight - ((value - minY) / (maxY - minY || 1)) * plotHeight;

  const spanDays = (maxX - minX) / 86_400_000;
  const dayTicks = Math.max(2, Math.floor(plotWidth / 130));
  const withTime = spanDays < dayTicks;
  const timeTicks = timeAxis(minX, maxX, withTime ? Math.max(2, Math.floor(plotWidth / 180)) : dayTicks);
  const tickFormat = withTime ? "MMM d, h:mm a" : "MMM d";
  const showDots = readings.length <= MAX_DOTS;

  function pointerIndex(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    let nearest = 0;
    let best = Infinity;
    readings.forEach((reading, index) => {
      const distance = Math.abs(x(reading.time) - offsetX);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    return nearest;
  }

  const activeReading = active !== null ? (readings[active] ?? null) : null;
  const activeX = activeReading ? x(activeReading.time) : 0;

  return (
    <div ref={containerRef} className="w-full">
      <div className="relative">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${mode === "total" ? "Total" : "Gained"} views across ${readings.length} tracking ${readings.length === 1 ? "reading" : "readings"}`}
          tabIndex={0}
          className="focus-visible:ring-ring/50 touch-none rounded outline-none focus-visible:ring-2"
          onPointerMove={(event) => setActive(pointerIndex(event))}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((current) => current ?? readings.length - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              setActive((current) => {
                const next = (current ?? 0) + (event.key === "ArrowRight" ? 1 : -1);
                return Math.max(0, Math.min(readings.length - 1, next));
              });
            }
          }}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                y1={y(tick)}
                x2={width - PAD.right}
                y2={y(tick)}
                stroke="currentColor"
                strokeWidth="1"
                className="text-border"
              />
              <text
                x={PAD.left - 8}
                y={y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {compact(tick)}
              </text>
            </g>
          ))}

          {timeTicks.map((tick, index) => (
            <g key={tick}>
              <line
                x1={x(tick)}
                y1={PAD.top}
                x2={x(tick)}
                y2={PAD.top + plotHeight + 4}
                stroke="currentColor"
                strokeWidth="1"
                className="text-border"
              />
              <text
                x={x(tick)}
                y={HEIGHT - 12}
                textAnchor={index === 0 ? "start" : index === timeTicks.length - 1 ? "end" : "middle"}
                className="fill-muted-foreground text-[11px]"
              >
                {format(new Date(tick), tickFormat)}
              </text>
            </g>
          ))}

          {start !== null && (
            <g>
              <line
                x1={PAD.left}
                y1={y(start)}
                x2={width - PAD.right}
                y2={y(start)}
                stroke="currentColor"
                strokeDasharray="4 4"
                className="text-muted-foreground/70"
              />
              <text
                x={width - PAD.right}
                y={y(start) - 5}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                Starting views · {formatNumber(start)}
              </text>
            </g>
          )}

          {failures.map((log) => (
            <path
              key={log.id}
              d={crossPath(x(+new Date(log.tracked_at)), PAD.top + plotHeight + 10, 3)}
              stroke="var(--destructive)"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            >
              <title>{`Fetch failed ${formatDateTime(log.tracked_at)}: ${log.fetch_error}`}</title>
            </path>
          ))}

          {lines.map((line) => {
            const points = readings.map((reading) => ({
              x: x(reading.time),
              y: y(valueOf(reading, line.key)),
            }));
            return (
              <g key={line.key}>
                {points.length > 1 && (
                  <path
                    d={points
                      .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
                      .join(" ")}
                    fill="none"
                    stroke={line.color}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}
                {(showDots || points.length === 1) &&
                  points.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r={points.length === 1 ? 4.5 : 3.5}
                      fill={line.color}
                      stroke="var(--card)"
                      strokeWidth="1.5"
                    />
                  ))}
              </g>
            );
          })}

          {activeReading && (
            <g pointerEvents="none">
              <line
                x1={activeX}
                y1={PAD.top}
                x2={activeX}
                y2={PAD.top + plotHeight}
                stroke="currentColor"
                strokeWidth="1"
                className="text-muted-foreground/50"
              />
              {lines.map((line) => (
                <circle
                  key={line.key}
                  cx={activeX}
                  cy={y(valueOf(activeReading, line.key))}
                  r="5"
                  fill={line.color}
                  stroke="var(--card)"
                  strokeWidth="2"
                />
              ))}
            </g>
          )}
        </svg>

        {activeReading && (
          <div
            className="bg-popover text-popover-foreground pointer-events-none absolute top-2 z-10 w-56 rounded-lg border p-2.5 shadow-md"
            style={{
              left:
                activeX + 12 + 224 > width
                  ? Math.max(activeX - 12 - 224, 0)
                  : activeX + 12,
            }}
          >
            <p className="text-muted-foreground mb-1.5 text-xs">
              {formatDateTime(activeReading.log.tracked_at)}
            </p>
            {SERIES.map((line) => (
              <p key={line.key} className="flex items-baseline gap-2 text-sm">
                <svg width="10" height="2" className="shrink-0" aria-hidden="true">
                  <line x1="0" y1="1" x2="10" y2="1" stroke={line.color} strokeWidth="2" />
                </svg>
                <span className="font-medium tabular-nums">
                  {formatNumber(TOTAL[line.key](activeReading.log))}
                </span>
                <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                  {line.name}
                </span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {signed(activeReading.gained[line.key])}
                </span>
              </p>
            ))}
            <p className="text-muted-foreground mt-1.5 flex justify-between border-t pt-1.5 text-xs">
              <span>
                Earned{" "}
                <span className="text-foreground font-medium tabular-nums">
                  {formatCurrency(activeReading.log.earnings)}
                </span>
              </span>
              <span className="tabular-nums">CPM {formatCurrency(activeReading.log.cpm)}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function signed(value: number): string {
  if (value === 0) return "±0";
  return `${value > 0 ? "+" : "−"}${formatNumber(Math.abs(value))}`;
}

function crossPath(cx: number, cy: number, r: number): string {
  return `M${cx - r},${cy - r} L${cx + r},${cy + r} M${cx + r},${cy - r} L${cx - r},${cy + r}`;
}

function niceTicks(min: number, max: number, count: number): number[] {
  if (max <= min) max = min + 1;
  const rough = (max - min) / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(
    [1, 2, 2.5, 5, 10]
      .map((m) => m * magnitude)
      // Views are whole numbers; a 2.5 step would label its gridlines 3, 5, 8.
      .filter((s) => Number.isInteger(s))
      .find((s) => s >= rough) ?? magnitude * 10,
    1
  );
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let value = start; value < max + step; value += step) ticks.push(Math.round(value));
  return ticks;
}

function timeAxis(min: number, max: number, count: number): number[] {
  if (max === min) return [min];
  const ticks: number[] = [];
  for (let i = 0; i <= count; i++) ticks.push(min + ((max - min) * i) / count);
  return ticks;
}

function compact(value: number): string {
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(
    value
  );
}
