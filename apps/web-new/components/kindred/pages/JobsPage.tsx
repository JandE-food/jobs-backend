"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Megaphone, Search } from "lucide-react";
import { FindJobs } from "../jobs/FindJobs";
import { OfferJobs } from "../jobs/OfferJobs";
import { JobsGate } from "../jobs/board";

export function JobsPage() {
  const params = useSearchParams();
  const query = params.get("query")?.trim() ?? "";
  const offer = params.get("mode") === "offer";

  function modeHref(showOffer: boolean) {
    const next = new URLSearchParams(params.toString());
    if (showOffer) next.set("mode", "offer");
    else next.delete("mode");
    return next.size ? `/jobs?${next}` : "/jobs";
  }

  return (
    <JobsGate>
      <div className="mx-auto grid max-w-[620px] items-start gap-y-4 xl:max-w-[952px] xl:grid-cols-[minmax(0,620px)_300px] xl:gap-x-8">
        <div className="col-start-1 space-y-4">
          <header>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">Jobs</h1>
            <p className="mt-1 text-sm text-ink-mute">
              {offer
                ? "Post roles and manage who applies."
                : "Browse roles matched to your profile and availability."}
            </p>
          </header>

          <nav
            aria-label="Jobs sections"
            className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-1 shadow-card"
          >
            {[
              { id: "find", label: "Find a job", hint: "Roles matched to you", icon: Search },
              { id: "offer", label: "Offer a job", hint: "Post and manage roles", icon: Megaphone },
            ].map(({ id, label, hint, icon: Icon }) => {
              const active = (id === "offer") === offer;
              return (
                <Link
                  key={id}
                  href={modeHref(id === "offer")}
                  replace
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-brand-600 ${
                    active ? "bg-brand-600 text-white" : "text-ink"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  <span>
                    <span className="block text-sm font-extrabold">{label}</span>
                    <span className={`block text-xs ${active ? "text-brand-100" : "text-ink-mute"}`}>
                      {hint}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {offer ? (
          <OfferJobs />
        ) : (
          <FindJobs key={query} initialQuery={query} focusSearch={params.get("focus") === "search"} />
        )}
      </div>
    </JobsGate>
  );
}
