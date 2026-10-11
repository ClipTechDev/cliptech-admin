"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { SubmissionsTable } from "@/components/submissions/submissions-table";

export function SubmissionsBrowser() {
  const router = useRouter();
  const legacy = useSearchParams().get("submission");

  React.useEffect(() => {
    if (legacy) router.replace(`/submissions/${legacy}`);
  }, [legacy, router]);

  return <SubmissionsTable onSelect={(id) => router.push(`/submissions/${id}`)} />;
}
