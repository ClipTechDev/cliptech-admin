"use client";

import * as React from "react";

import type { ReportFormatContext } from "@/lib/report-format";

const ReportFormat = React.createContext<ReportFormatContext>({
  currency: "USD",
  timezone: "UTC",
});

export function ReportFormatProvider({
  value,
  children,
}: {
  value: ReportFormatContext;
  children: React.ReactNode;
}) {
  return <ReportFormat.Provider value={value}>{children}</ReportFormat.Provider>;
}

export function useReportFormat(): ReportFormatContext {
  return React.useContext(ReportFormat);
}
