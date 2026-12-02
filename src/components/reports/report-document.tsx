"use client";

import { formatReportDateTime } from "@/lib/report-format";
import type { ReportDocument as ReportDocumentType } from "@/schemas/report";
import { ReportFormatProvider } from "@/components/reports/report-context";
import { ReportBlockView } from "@/components/reports/report-block";

function sectionNumber(number: number): string {
  return String(number).padStart(2, "0");
}

export function ReportDocument({ report }: { report: ReportDocumentType }) {
  const format = { currency: report.currency, timezone: report.timezone };
  const period = `${formatReportDateTime(report.period.from, report.timezone)} – ${formatReportDateTime(
    report.period.to,
    report.timezone
  )}`;

  return (
    <ReportFormatProvider value={format}>
      <article className="bg-background mx-auto w-full max-w-5xl space-y-10 rounded-xl border p-6 sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="space-y-6 break-after-page">
          <div className="space-y-2">
            <p className="text-primary text-xs font-semibold tracking-widest uppercase">{report.prepared_by}</p>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{report.title}</h1>
            <p className="text-primary text-lg font-semibold">{report.subject.name}</p>
          </div>

          {report.subject.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={report.subject.image_url}
              alt=""
              className="aspect-[3/1] w-full rounded-lg border object-cover"
            />
          )}

          <dl className="divide-y overflow-hidden rounded-lg border text-sm">
            {[
              ["Campaign", report.subject.name],
              ["Campaign ID", report.subject.id],
              ["Reporting period", period],
              ["Report generated", formatReportDateTime(report.generated_at, report.timezone)],
              ["Prepared by", report.prepared_by],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[10rem_1fr] gap-4 px-4 py-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>

          {report.sections.length > 1 && (
            <nav aria-label="Report contents" className="space-y-2">
              <h2 className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">Contents</h2>
              <ol className="grid gap-1 text-sm sm:grid-cols-2">
                {report.sections.map((section) => (
                  <li key={section.key}>
                    <a href={`#report-${section.key}`} className="hover:text-primary flex gap-2">
                      <span className="text-muted-foreground tabular-nums">{sectionNumber(section.number)}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <p className="text-muted-foreground text-xs">Confidential — for the intended recipient only.</p>
        </header>

        {report.sections.map((section) => (
          <section
            key={section.key}
            id={`report-${section.key}`}
            className="scroll-mt-20 space-y-6 break-before-page"
          >
            <div className="border-primary space-y-1 border-b-2 pb-2">
              <h2 className="font-heading text-2xl font-bold tracking-tight">
                {sectionNumber(section.number)}. {section.title}
              </h2>
              <p className="text-muted-foreground text-sm">{section.summary}</p>
            </div>
            {section.blocks.map((block) => (
              <ReportBlockView key={block.key} block={block} />
            ))}
          </section>
        ))}

        <footer className="text-muted-foreground border-t pt-4 text-xs">
          {report.title} · {report.subject.name} · Schema v{report.schema_version}
        </footer>
      </article>
    </ReportFormatProvider>
  );
}
