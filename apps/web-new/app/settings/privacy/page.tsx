import Link from "next/link";

import { PrivacyActions } from "@/components/privacy-actions";

export default function PrivacyPage() {
  return (
    <main className="page-shell">
      <section className="page-header">
        <span className="hero-kicker">Privacy</span>
        <h1>Privacy controls</h1>
        <p className="muted-copy">
          Request account deletion and export your data from one place while signed
          in to your account.
        </p>
        <Link className="secondary-button" href="/">
          Back home
        </Link>
      </section>
      <PrivacyActions />
    </main>
  );
}
