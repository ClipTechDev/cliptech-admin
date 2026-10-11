"use client";

import * as React from "react";
import { endOfDay, format, parse, startOfDay } from "date-fns";

import { cn } from "@/lib/utils";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import { useSubmissionAllLogsQuery } from "@/hooks/use-submissions";
import type { ViewLog } from "@/schemas/submission";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QueryState } from "@/components/shared/query-state";
import { StatCard } from "@/components/shared/stat-card";
import {
  SERIES,
  ViewLogChart,
  signed,
  type ChartMode,
  type ChartReading,
  type SeriesKey,
} from "@/components/submissions/view-log-chart";

const PRESETS = [
  { key: "24h", label: "24h", hours: 24 },
  { key: "7d", label: "7d", hours: 24 * 7 },
  { key: "30d", label: "30d", hours: 24 * 30 },
  { key: "all", label: "All", hours: null },
] as const;

type PresetKey = (typeof PRESETS)[number]["key"] | "custom";

const TABLE_PAGE = 25;

export function TrackingHistory({
  submissionId,
  startingViews,
}: {
  submissionId: string;
  startingViews: number | null;
}) {
  const { data, isLoading, error, refetch } = useSubmissionAllLogsQuery(submissionId);

  const [preset, setPreset] = React.useState<PresetKey>("all");
  const [custom, setCustom] = React.useState({ from: "", to: "" });
  const [mode, setMode] = React.useState<ChartMode>("total");
  const [visible, setVisible] = React.useState<SeriesKey[]>(["raw", "eligible", "payable"]);
  const [shown, setShown] = React.useState(TABLE_PAGE);

  const all = React.useMemo(() => {
    const ordered = [...(data?.logs ?? [])].sort(
      (a, b) => +new Date(a.tracked_at) - +new Date(b.tracked_at)
    );

    const readings: ChartReading[] = [];
    const failures: ViewLog[] = [];

    // What the very first reading is measured against: the post as it stood
    // when it was submitted, having earned nothing. Without it the first
    // reading shows no gain and every total below comes out short by whatever
    // that reading already carried. Not known when the oldest readings were
    // not loaded, so the first one shown then gains nothing.
    let previous: Pick<ViewLog, "raw_views" | "eligible_views" | "payable_views" | "earnings"> | null =
      data?.truncated
        ? null
        : {
            raw_views: startingViews ?? ordered.find((log) => !log.fetch_error)?.raw_views ?? 0,
            eligible_views: 0,
            payable_views: 0,
            earnings: 0,
          };

    for (const log of ordered) {
      if (log.fetch_error) {
        failures.push(log);
        continue;
      }
      readings.push({
        log,
        time: +new Date(log.tracked_at),
        gained: {
          raw: previous ? log.raw_views - previous.raw_views : 0,
          eligible: previous ? log.eligible_views - previous.eligible_views : 0,
          payable: previous ? log.payable_views - previous.payable_views : 0,
        },
        earnedDelta: previous ? log.earnings - previous.earnings : 0,
      });
      previous = log;
    }

    return { readings, failures };
  }, [data, startingViews]);

  const range = rangeFor(preset, custom, all.readings.at(-1)?.time ?? null);

  const readings = all.readings.filter((r) => r.time >= range.from && r.time <= range.to);
  const failures = all.failures.filter((log) => {
    const time = +new Date(log.tracked_at);
    return time >= range.from && time <= range.to;
  });

  const first = readings[0];
  const last = readings.at(-1);
  const rawGained = readings.reduce((sum, reading) => sum + reading.gained.raw, 0);
  const payableGained = readings.reduce((sum, reading) => sum + reading.gained.payable, 0);
  const earned = readings.reduce((sum, reading) => sum + reading.earnedDelta, 0);
  const days = first && last ? (last.time - first.time) / 86_400_000 : 0;

  const byId = new Map(readings.map((reading) => [reading.log.id, reading]));
  const rows = [...readings.map((reading) => reading.log), ...failures]
    .sort((a, b) => +new Date(b.tracked_at) - +new Date(a.tracked_at))
    .map((log) => ({ log, reading: byId.get(log.id) }));

  function toggle(key: SeriesKey) {
    setVisible((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={error}
      isEmpty={(data?.logs.length ?? 0) === 0}
      emptyMessage="This post hasn't been polled yet."
      onRetry={() => void refetch()}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              label="Date range"
              options={PRESETS.map((item) => ({ key: item.key, label: item.label }))}
              value={preset === "custom" ? null : preset}
              onChange={(key) => {
                setPreset(key as PresetKey);
                setShown(TABLE_PAGE);
              }}
            />
            <DateRangePicker
              from={custom.from}
              to={custom.to}
              placeholder="Custom dates"
              defaultMonth={first ? format(first.time, "yyyy-MM-dd") : undefined}
              onChange={(next) => {
                setCustom(next);
                setPreset(next.from || next.to ? "custom" : "all");
                setShown(TABLE_PAGE);
              }}
            />
          </div>
          <Segmented
            label="Chart mode"
            options={[
              { key: "total", label: "Total" },
              { key: "gained", label: "Gained per reading" },
            ]}
            value={mode}
            onChange={(key) => setMode(key as ChartMode)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Views gained"
            value={signed(rawGained)}
            hint={
              first && last && days >= 1
                ? `${formatNumber(Math.round((last.log.raw_views - first.log.raw_views) / days))} per day`
                : "in this range"
            }
          />
          <StatCard label="Payable gained" value={signed(payableGained)} hint="after minimum and cap" />
          <StatCard label="Earned in range" value={formatCurrency(earned)} />
          <StatCard
            label="Readings"
            value={formatNumber(readings.length)}
            hint={
              failures.length > 0
                ? `${failures.length} failed ${failures.length === 1 ? "poll" : "polls"}`
                : "no failed polls"
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SERIES.map((line) => {
            const on = visible.includes(line.key);
            return (
              <button
                key={line.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(line.key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  on ? "bg-card" : "text-muted-foreground opacity-60"
                )}
              >
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: on ? line.color : "transparent", border: `1.5px solid ${line.color}` }}
                />
                {line.name}
              </button>
            );
          })}
          {failures.length > 0 && (
            <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <svg width="10" height="10" aria-hidden="true">
                <path
                  d="M2 2 L8 8 M8 2 L2 8"
                  stroke="var(--destructive)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              Failed poll
            </span>
          )}
        </div>

        <ViewLogChart
          readings={readings}
          failures={failures}
          mode={mode}
          visible={visible}
          startingViews={startingViews}
        />

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tracked</TableHead>
                <TableHead className="text-right">Raw</TableHead>
                <TableHead className="text-right">Gained</TableHead>
                <TableHead className="text-right">Eligible</TableHead>
                <TableHead className="text-right">Payable</TableHead>
                <TableHead className="text-right">Earned</TableHead>
                <TableHead className="text-right">CPM</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground py-6 text-center">
                    No readings in this range.
                  </TableCell>
                </TableRow>
              )}
              {rows.slice(0, shown).map(({ log, reading }) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap">
                    {formatDateTime(log.tracked_at)}
                    {log.fetch_error && (
                      <span className="text-destructive block max-w-md text-xs whitespace-normal">
                        {log.fetch_error}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {log.fetch_error ? "—" : formatNumber(log.raw_views)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right tabular-nums">
                    {reading ? signed(reading.gained.raw) : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {log.fetch_error ? "—" : formatNumber(log.eligible_views)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {log.fetch_error ? "—" : formatNumber(log.payable_views)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {log.fetch_error ? "—" : formatCurrency(log.earnings)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right tabular-nums">
                    {formatCurrency(log.cpm)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">
            Showing {formatNumber(Math.min(shown, rows.length))} of {formatNumber(rows.length)}{" "}
            readings in this range
            {data?.truncated && ` · only the ${formatNumber(data.logs.length)} most recent of ${formatNumber(data.total)} were loaded`}
            .
          </p>
          {rows.length > shown && (
            <Button variant="outline" size="sm" onClick={() => setShown((count) => count + TABLE_PAGE)}>
              Show more
            </Button>
          )}
        </div>
      </div>
    </QueryState>
  );
}

function rangeFor(
  preset: PresetKey,
  custom: { from: string; to: string },
  latest: number | null
): { from: number; to: number } {
  if (preset === "custom") {
    return {
      from: custom.from ? +startOfDay(parse(custom.from, "yyyy-MM-dd", new Date())) : -Infinity,
      to: custom.to ? +endOfDay(parse(custom.to, "yyyy-MM-dd", new Date())) : Infinity,
    };
  }
  const hours = PRESETS.find((item) => item.key === preset)?.hours ?? null;
  if (hours === null || latest === null) return { from: -Infinity, to: Infinity };
  return { from: latest - hours * 3_600_000, to: Infinity };
}

function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: string; label: string }[];
  value: string | null;
  onChange: (key: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="bg-muted inline-flex rounded-lg p-0.5">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          aria-pressed={value === option.key}
          onClick={() => onChange(option.key)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
            value === option.key
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
