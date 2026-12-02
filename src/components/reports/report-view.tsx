"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ListChecks, Printer } from "lucide-react";

import { useCampaignReportQuery, useReportSectionsQuery } from "@/hooks/use-reports";
import { useUrlParam } from "@/hooks/use-url-param";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckboxGroup } from "@/components/shared/checkbox-group";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { RefreshButton } from "@/components/shared/refresh-button";
import { ReportDocument } from "@/components/reports/report-document";

function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function timezoneOptions(current: string): string[] {
  const zones =
    typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return Array.from(new Set([current, browserTimezone(), "UTC", ...zones]));
}

function parseSections(raw: string | null): string[] {
  return raw ? raw.split(",").filter(Boolean) : [];
}

export function ReportView({ campaignId }: { campaignId: string }) {
  const [tzParam, setTzParam] = useUrlParam("tz");
  const [sectionsParam, setSectionsParam] = useUrlParam("sections");

  const timezone = tzParam || browserTimezone();
  const sections = React.useMemo(() => parseSections(sectionsParam), [sectionsParam]);
  const options = React.useMemo(() => ({ timezone, sections }), [timezone, sections]);

  const { data: report, isLoading, isFetching, error, refetch, dataUpdatedAt } =
    useCampaignReportQuery(campaignId, options);
  const { data: catalog = [] } = useReportSectionsQuery();

  const zones = React.useMemo(() => timezoneOptions(timezone), [timezone]);
  const sectionOptions = catalog.map((section) => ({
    value: section.key,
    label: section.title,
    description: section.summary,
  }));
  const chosen = sections.length > 0 ? sections : catalog.map((section) => section.key);

  function chooseSections(next: string[]) {
    const all = next.length === 0 || next.length === catalog.length;
    setSectionsParam(all ? null : next.join(","));
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6">
      <div className="print:hidden">
        <PageHeader
          title="Campaign report"
          description={report ? report.subject.name : "Generating report…"}
          actions={
            <>
              <Button variant="outline" render={<Link href={`/campaigns/${campaignId}`} />}>
                <ArrowLeft />
                Campaign
              </Button>

              <Select value={timezone} onValueChange={(next) => setTzParam(next ? String(next) : null)}>
                <SelectTrigger className="w-56" aria-label="Report timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {zones.map((zone) => (
                    <SelectItem key={zone} value={zone}>
                      {zone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Popover>
                <PopoverTrigger render={<Button variant="outline" disabled={catalog.length === 0} />}>
                  <ListChecks />
                  Sections
                  {sections.length > 0 && (
                    <span className="text-muted-foreground tabular-nums">
                      {sections.length}/{catalog.length}
                    </span>
                  )}
                </PopoverTrigger>
                <PopoverContent align="end" className="w-96 space-y-3">
                  <p className="text-sm font-medium">Sections to include</p>
                  <CheckboxGroup
                    name="report-sections"
                    options={sectionOptions}
                    value={chosen}
                    onChange={chooseSections}
                    className="sm:grid-cols-1"
                  />
                </PopoverContent>
              </Popover>

              <RefreshButton
                onRefresh={() => void refetch()}
                isRefreshing={isFetching}
                updatedAt={dataUpdatedAt}
              />

              <Button onClick={() => window.print()} disabled={!report}>
                <Printer />
                Print / PDF
              </Button>
            </>
          }
        />
      </div>

      <QueryState isLoading={isLoading} error={error} onRetry={() => void refetch()}>
        {report && (
          <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <ReportDocument report={report} />
          </div>
        )}
      </QueryState>
    </div>
  );
}
