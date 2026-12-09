import { Suspense } from "react";

import { SignupPage } from "@/components/kindred/pages/SignupPage";

export default function Signup() {
  return (
    <Suspense fallback={null}>
      <SignupPage />
    </Suspense>
  );
}
