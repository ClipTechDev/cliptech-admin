"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  humanise,
  orDash,
  platformLabel,
} from "@/lib/format";
import { useCampaignQuery } from "@/hooks/use-campaigns";
import { useSubmissionQuery } from "@/hooks/use-submissions";
import { useUserQuery } from "@/hooks/use-users";
import { Button } from "@/components/ui/button";
import { DetailList } from "@/components/shared/detail-list";
import { DetailSection } from "@/components/shared/detail-section";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { RecordActivity } from "@/components/shared/record-activity";
import { StatCard } from "@/components/shared/stat-card";
import { SubmissionActions } from "@/components/submissions/submission-actions";
import { SubmissionStatusBadge } from "@/components/submissions/submission-status-badge";
import { TrackingHistory } from "@/components/submissions/tracking-history";

export function SubmissionDetail({ submissionId }: { submissionId: string }) {
  const { data: submission, isLoading, error, refetch } = useSubmissionQuery(submissionId);

  return (
    <QueryState isLoading={isLoading} error={error} onRetry={() => void refetch()}>
      {submission && (
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="space-y-3">
            <Button
              size="sm"
              variant="ghost"
              className="-ml-2"
              render={<Link href="/submissions" />}
            >
              <ArrowLeft />
              Submissions
            </Button>
            <PageHeader
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {submission.campaign_name || "Submission"}
                  <SubmissionStatusBadge status={submission.status} />
                </span>
              }
              description={`${platformLabel(submission.platform)} post, submitted ${formatDateTime(
                submission.submitted_at
              )}`}
              actions={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    render={
                      <a href={submission.post_url} target="_blank" rel="noopener noreferrer" />
                    }
                  >
                    <ExternalLink />
                    Open post
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    render={<Link href={`/users/${submission.user_id}`} />}
                  >
                    View creator
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    render={<Link href={`/campaigns/${submission.campaign_id}`} />}
                  >
                    View campaign
                  </Button>
                </>
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
            <StatCard
              label="Starting views"
              tone="muted"
              value={
                submission.starting_views === null
                  ? "Not checked"
                  : formatNumber(submission.starting_views)
              }
            />
            <StatCard label="Raw views" value={formatNumber(submission.raw_views)} />
            <StatCard label="Eligible views" value={formatNumber(submission.eligible_views)} />
            <StatCard label="Payable views" value={formatNumber(submission.payable_views)} />
            <StatCard label="Earned" value={formatCurrency(submission.earnings)} />
            <StatCard label="Credited" value={formatCurrency(submission.credited_amount)} />
            <StatCard label="Pending" value={formatCurrency(submission.pending_amount)} />
          </div>

          <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="min-w-0 space-y-6">
              <DetailSection
                title="Tracking history"
                description="Every reading the tracker has taken. Pick a date range, switch between running totals and views gained per reading, and click a series to hide it."
              >
                <TrackingHistory
                  submissionId={submission.id}
                  startingViews={submission.starting_views}
                />
              </DetailSection>

              <RecordActivity recordId={submission.id} />
            </div>

            <div className="min-w-0 space-y-6">
              <SubmissionActions submission={submission} />

              <SourceContent campaignId={submission.campaign_id} />

              <DetailSection title="Details">
                <SubmissionMeta submission={submission} />
              </DetailSection>

              <p className="text-muted-foreground text-xs">
                Starting views are set when the post first passes its checks, and moved up if
                it is re-checked after it stopped tracking — views below that line are never
                earned here. Payable views are what the campaign pays for after its minimum and
                per-post cap. Pending is earned but not yet paid; it moves to credited once the
                campaign has ended and its earnings are released.
              </p>
            </div>
          </div>
        </div>
      )}
    </QueryState>
  );
}

function SubmissionMeta({ submission }: { submission: import("@/schemas/submission").Submission }) {
  // The submission carries only a user id; the name is a separate lookup that
  // needs the "users" role, so its absence is not an error worth showing.
  const { data: user } = useUserQuery(submission.user_id);

  return (
    <DetailList
      items={[
        {
          label: "Creator",
          value: user ? `${user.name} · ${user.email}` : <code className="text-xs">{submission.user_id}</code>,
          wide: true,
        },
        {
          label: "Campaign",
          value: submission.campaign_name || (
            <code className="text-xs break-all">{submission.campaign_id}</code>
          ),
          wide: true,
        },
        { label: "Platform", value: platformLabel(submission.platform) },
        {
          label: "Platform post ID",
          value: <code className="text-xs break-all">{submission.platform_post_id}</code>,
        },
        { label: "Submitted", value: formatDateTime(submission.submitted_at) },
        { label: "Last tracked", value: formatDateTime(submission.last_tracked_at) },
        { label: "Next tracking", value: formatDateTime(submission.next_tracking_at) },
        {
          label: "Submission ID",
          value: <code className="text-xs break-all">{submission.id}</code>,
        },
        ...(submission.rejection_reason
          ? [
              {
                label: submission.status === "flagged" ? "Flag note" : "Rejection reason",
                value: submission.rejection_reason,
                wide: true,
              },
            ]
          : []),
        ...(submission.invalid_reason
          ? [
              {
                label: "Invalidated",
                value: `${humanise(submission.invalid_reason)} · ${formatDateTime(
                  submission.invalidated_at
                )}`,
                wide: true,
              },
            ]
          : []),
        { label: "Post URL", value: orDash(submission.post_url), wide: true },
      ]}
    />
  );
}

function SourceContent({ campaignId }: { campaignId: string }) {
  const { data: campaign } = useCampaignQuery(campaignId);
  if (!campaign) return null;

  return (
    <DetailSection
      title="Source content"
      description="Check the post is clipped from this campaign's source material before approving it."
    >
      {campaign.content_links.length === 0 ? (
        <p className="text-muted-foreground text-sm">This campaign has no source links.</p>
      ) : (
        <ul className="space-y-1">
          {campaign.content_links.map((link) => (
            <li key={link} className="min-w-0">
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1 text-sm hover:underline"
              >
                <span className="truncate">{link}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </DetailSection>
  );
}
