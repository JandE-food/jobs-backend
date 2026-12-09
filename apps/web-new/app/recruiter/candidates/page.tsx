import { Suspense } from "react";

import { RecruiterCandidatesPage } from "@/components/kindred/pages/RecruiterCandidatesPage";

export default function RecruiterCandidatesRoute() {
  return (
    <Suspense fallback={null}>
      <RecruiterCandidatesPage />
    </Suspense>
  );
}
