import { notFound } from "next/navigation";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { submissionDetailOptions } from "@/hooks/use-submissions";
import { ApiError } from "@/lib/api-client";
import { serverFetch } from "@/lib/api-server";
import { getQueryClient } from "@/lib/query-client";
import { SubmissionDetail } from "@/components/submissions/submission-detail";

export default async function SubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const queryClient = getQueryClient();
  try {
    await queryClient.fetchQuery(submissionDetailOptions(id, serverFetch));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SubmissionDetail submissionId={id} />
    </HydrationBoundary>
  );
}
