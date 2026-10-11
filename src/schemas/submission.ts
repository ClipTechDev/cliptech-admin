import type { PageMeta } from "@/schemas/common";
import type { SocialPlatform } from "@/schemas/social-account";

/**
 * Mirrors submission.Response and submission.LogResponse in cliptech-api
 * (internal/features/submission/dto.go).
 */

export const SUBMISSION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "flagged",
  "invalidated",
] as const;

export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  pending: "Awaiting review",
  approved: "Approved",
  rejected: "Rejected",
  flagged: "Flagged",
  invalidated: "Invalidated",
};

/**
 * Where a post's money has got to. A different axis from status: an approved
 * post can be unpaid, part paid, or fully settled.
 */
export const PAYMENT_STATUSES = ["unpaid", "pending", "paid"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * Mirrors `allowed_submission_invalid_reasons` in cliptech-api's config.yaml.
 * The column is a plain VARCHAR, so this list is the only thing keeping the
 * values consistent - and the API rejects anything outside its own copy.
 */
export const INVALID_REASONS = [
  "post_deleted",
  "post_private",
  "post_edited",
  "ownership_mismatch",
  "duplicate_submission",
  "account_disconnected",
  "account_auth_failed",
  "campaign_ended",
  "below_minimum_views",
  "fraudulent_views",
] as const;

export type InvalidReason = (typeof INVALID_REASONS)[number];

export type Submission = {
  id: string;
  campaign_id: string;
  campaign_name: string;
  user_id: string;
  social_account_id: string | null;

  platform: SocialPlatform;
  post_url: string;
  platform_post_id: string;

  /** Frozen at submission time; views below this were not earned here. */
  starting_views: number | null;
  raw_views: number;
  eligible_views: number;
  payable_views: number;

  earnings: number;
  credited_amount: number;
  /** earnings - credited: earned but not yet paid out by a snapshot. */
  pending_amount: number;

  status: SubmissionStatus;
  issues: SubmissionIssue[];
  can_recheck: boolean;
  invalid_reason: string | null;
  invalidated_at: string | null;
  /** Also carries the note when a post is flagged, not only when rejected. */
  rejection_reason: string | null;

  submitted_at: string;
  last_tracked_at: string | null;
  next_tracking_at: string | null;
};

export type SubmissionsListResponse = {
  success: boolean;
  submissions: Submission[];
  pagination: PageMeta;
};

export type SubmissionResponse = {
  success: boolean;
  message?: string;
  submission: Submission;
};

/**
 * One tracking poll. A row exists for every attempt including failures - the
 * point of the table is the history, so a gap would misrepresent what was
 * known when. `raw_views` is what the provider actually returned and can fall
 * below an earlier reading; earnings only ever ratchet up.
 */
export type ViewLog = {
  id: string;
  raw_views: number;
  eligible_views: number;
  payable_views: number;
  earnings: number;
  cpm: number;
  fetch_error: string | null;
  tracked_at: string;
};

export type ViewLogsResponse = {
  success: boolean;
  logs: ViewLog[];
  pagination: PageMeta;
};

export const SUBMISSION_ISSUE_CODES = [
  "account_disconnected",
  "tracking_unavailable",
  "post_unreadable",
  "not_post_owner",
  "missing_hashtags",
  "views_unavailable",
  "not_video",
  "page_not_joined",
  "missing_mention",
  "missing_caption_text",
] as const;

const ISSUE_LABELS: Record<SubmissionIssueCode, string> = {
  account_disconnected: "The creator has no connected account on this platform",
  tracking_unavailable: "We can't track posts on this platform right now",
  post_unreadable: "We couldn't open the post - it may be deleted or private",
  not_post_owner: "The post isn't on any of the creator's connected accounts",
  missing_hashtags: "Required hashtags are missing from the caption",
  views_unavailable: "The post doesn't report views (e.g. a photo, not a video)",
  not_video: "The post is a photo, carousel or text post, not a video",
  page_not_joined: "Posted from a page that hasn't joined this campaign",
  missing_mention: "The required mention is missing from the caption",
  missing_caption_text: "Required caption text is missing",
};

export function issueLabel(issue: SubmissionIssue): string {
  const label = ISSUE_LABELS[issue.code as SubmissionIssueCode] ?? issue.code;
  return issue.detail ? `${label}: ${issue.detail}` : label;
}

export type SubmissionIssueCode = (typeof SUBMISSION_ISSUE_CODES)[number];

export type SubmissionIssue = {
  code: SubmissionIssueCode | string;
  detail?: string;
};

export function canApprove(submission: Submission): boolean {
  return submission.status === "pending" && submission.issues.length === 0;
}

export function canReject(submission: Submission): boolean {
  return (
    submission.status === "pending" ||
    submission.status === "approved" ||
    submission.status === "flagged"
  );
}

export function canFlag(submission: Submission): boolean {
  return submission.status === "approved";
}

export function canUnflag(submission: Submission): boolean {
  return submission.status === "flagged";
}

export function canInvalidate(submission: Submission): boolean {
  return submission.status === "approved" || submission.status === "flagged";
}
