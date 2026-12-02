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

const TIMEZONES = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
  { value: "UTC", label: "UTC" },
];
const DEFAULT_TIMEZONE = TIMEZONES[0].value;

function parseSections(raw: string | null): string[] {
  return raw ? raw.split(",").filter(Boolean) : [];
}

export function ReportView({ campaignId }: { campaignId: string }) {
  const [tzParam, setTzParam] = useUrlParam("tz");
  const [sectionsParam, setSectionsParam] = useUrlParam("sections");

  const timezone = TIMEZONES.find((zone) => zone.value === tzParam)?.value ?? DEFAULT_TIMEZONE;
  const sections = React.useMemo(() => parseSections(sectionsParam), [sectionsParam]);
  const options = React.useMemo(() => ({ timezone, sections }), [timezone, sections]);

  const { data: report, isLoading, isFetching, error, refetch, dataUpdatedAt } =
    useCampaignReportQuery(campaignId, options);
  const { data: catalog = [] } = useReportSectionsQuery();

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

              <Select
                value={timezone}
                onValueChange={(next) => setTzParam(next && next !== DEFAULT_TIMEZONE ? String(next) : null)}
              >
                <SelectTrigger className="w-48" aria-label="Report timezone">
                  <SelectValue>
                    {(value: string) => TIMEZONES.find((zone) => zone.value === value)?.label ?? value}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((zone) => (
                    <SelectItem key={zone.value} value={zone.value}>
                      {zone.label}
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
