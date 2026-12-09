import { Suspense } from "react";

import { JobsPage } from "@/components/kindred/pages/JobsPage";

export default function Jobs() {
  return (
    <Suspense fallback={null}>
      <JobsPage />
    </Suspense>
  );
}
