export type ReportValueKind =
  | "number"
  | "currency"
  | "percent"
  | "text"
  | "date"
  | "datetime"
  | "link"
  | "status";

export type ReportTone = "positive" | "warning" | "negative" | "neutral";

export type ReportValue = {
  kind: ReportValueKind;
  number?: number;
  text?: string;
  href?: string;
  tone?: ReportTone;
  available: boolean;
  note?: string;
};

export type ReportMetric = {
  key: string;
  label: string;
  definition?: string;
  value: ReportValue;
};

export type ReportColumn = {
  key: string;
  label: string;
  kind: ReportValueKind;
};

export type ReportTable = {
  columns: ReportColumn[];
  rows: Record<string, ReportValue>[];
  empty?: string;
  footer?: string;
};

export type ReportSeries = {
  key: string;
  label: string;
  values: (number | null)[];
};

export type ReportHighlight = {
  from: string;
  to: string;
  label?: string;
};

export type ReportChart = {
  type: "line" | "bar";
  x_kind: ReportValueKind;
  y_kind: ReportValueKind;
  categories: string[];
  series: ReportSeries[];
  highlights?: ReportHighlight[];
};

export type ReportChartPanel = {
  key: string;
  title: string;
  description?: string;
  chart: ReportChart;
};

type BlockBase = {
  key: string;
  title?: string;
  description?: string;
};

export type ReportBlock =
  | (BlockBase & { type: "metrics"; metrics: ReportMetric[] })
  | (BlockBase & { type: "table"; table: ReportTable })
  | (BlockBase & { type: "chart"; chart: ReportChart })
  | (BlockBase & { type: "chart_grid"; charts: ReportChartPanel[] })
  | (BlockBase & { type: "notes"; notes: string[] });

export type ReportBlockType = ReportBlock["type"];

export type ReportSectionInfo = {
  key: string;
  title: string;
  summary: string;
};

export type ReportSection = ReportSectionInfo & {
  number: number;
  blocks: ReportBlock[];
};

export type ReportDocument = {
  schema_version: string;
  title: string;
  subject: {
    type: string;
    id: string;
    name: string;
    image_url: string | null;
  };
  period: { from: string; to: string };
  generated_at: string;
  timezone: string;
  currency: string;
  prepared_by: string;
  sections: ReportSection[];
  available_sections: ReportSectionInfo[];
};

export type ReportResponse = {
  success: boolean;
  report: ReportDocument;
};

export type ReportSectionsResponse = {
  success: boolean;
  sections: ReportSectionInfo[];
};

export type ReportOptions = {
  timezone: string;
  sections: string[];
};
