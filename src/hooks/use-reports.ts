import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { clientFetch, type ApiFetcher } from "@/lib/api-client";
import type {
  ReportOptions,
  ReportResponse,
  ReportSectionsResponse,
} from "@/schemas/report";

export const reportsKeys = {
  all: ["reports"] as const,
  sections: () => [...reportsKeys.all, "sections"] as const,
  campaign: (id: string, options: ReportOptions) =>
    [...reportsKeys.all, "campaign", id, options.timezone, options.sections.join(",")] as const,
};

export function reportSectionsOptions(fetcher: ApiFetcher = clientFetch) {
  return queryOptions({
    queryKey: reportsKeys.sections(),
    queryFn: () => fetcher<ReportSectionsResponse>("/admin/reports/sections"),
    select: (response: ReportSectionsResponse) => response.sections,
    staleTime: Infinity,
  });
}

export function campaignReportOptions(
  id: string,
  options: ReportOptions,
  fetcher: ApiFetcher = clientFetch
) {
  return queryOptions({
    queryKey: reportsKeys.campaign(id, options),
    queryFn: () =>
      fetcher<ReportResponse>(`/admin/campaigns/${id}/report`, {
        query: {
          tz: options.timezone,
          sections: options.sections.length > 0 ? options.sections.join(",") : undefined,
        },
      }),
    select: (response: ReportResponse) => response.report,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

export function useReportSectionsQuery() {
  return useQuery(reportSectionsOptions());
}

export function useCampaignReportQuery(id: string, options: ReportOptions) {
  return useQuery(campaignReportOptions(id, options));
}
