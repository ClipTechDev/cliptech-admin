"use client";

import { cn } from "@/lib/utils";
import { isNumericKind } from "@/lib/report-format";
import type { ReportTable } from "@/schemas/report";
import { ReportValueView } from "@/components/reports/report-value";

export function TableBlock({ table }: { table: ReportTable }) {
  if (table.rows.length === 0) {
    return (
      <p className="text-muted-foreground rounded-lg border border-dashed px-3 py-4 text-sm">
        {table.empty || "Nothing to show."}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border print:overflow-visible">
        <table className="w-full text-sm print:text-[11px]">
          <thead className="bg-muted/60 text-left">
            <tr>
              {table.columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    "px-3 py-2 font-medium whitespace-nowrap print:px-2 print:whitespace-normal",
                    isNumericKind(column.kind) && "text-right"
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index} className="border-t align-top break-inside-avoid">
                {table.columns.map((column) => {
                  const value = row[column.key];
                  return (
                    <td
                      key={column.key}
                      className={cn(
                        "px-3 py-2 print:px-2",
                        isNumericKind(column.kind) && "text-right whitespace-nowrap tabular-nums",
                        column.kind === "text" && "min-w-32",
                        (column.kind === "date" || column.kind === "datetime" || column.kind === "status" || column.kind === "link") &&
                          "whitespace-nowrap"
                      )}
                      title={value?.note || undefined}
                    >
                      {value ? <ReportValueView value={value} /> : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.footer && <p className="text-muted-foreground text-xs">{table.footer}</p>}
    </div>
  );
}
