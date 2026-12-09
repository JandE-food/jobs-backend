"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiUrl } from "../../api";
import { useKindredAuth } from "../app/kindred-provider";

type Opening = {
  id: string | number;
  title: string;
  company_name: string;
  company_slug: string;
  location: string;
  salary_range: string;
  status: string;
};

const action = "inline-flex min-h-11 items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800 focus-visible:outline-brand-600";
const panel = "rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6";

function Openings({ query }: { query: string }) {
  const [jobs, setJobs] = useState<Opening[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${apiUrl}/jobs`, { signal: controller.signal });
        if (!response.ok) throw new Error("Jobs unavailable");
        const data = await response.json() as { jobs: Opening[] };
        setJobs(data.jobs.filter(job => job.status === "published"));
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const visible = jobs?.filter(job =>
    [job.title, job.company_name, job.location].join(" ").toLowerCase().includes(query.toLowerCase())
  );
  if (!visible?.length) {
    return <p role="status" className="text-sm text-ink-mute">
      {error ? "Openings could not be loaded. Please try again later." : !jobs ? "Loading openings..." :
        query ? `No openings match "${query}".` : "No published openings yet."}
    </p>;
  }
  return <ul className="divide-y divide-line">
    {visible.map(job => <li key={job.id} className="py-3">
      <Link href={`/companies/${encodeURIComponent(job.company_slug)}`} className="font-bold text-brand-700 hover:underline">
        {job.title} at {job.company_name}
      </Link>
      <p className="text-sm text-ink-mute">{[job.location, job.salary_range].filter(Boolean).join(" · ")}</p>
    </li>)}
  </ul>;
}

export function JobsPage() {
  const { user, hydrated } = useKindredAuth();
  const query = useSearchParams().get("query")?.trim() ?? "";

  return (
    <div className="mx-auto grid max-w-4xl items-start gap-4 md:grid-cols-2">
      <h1 className="sr-only">Jobs</h1>
      <section aria-labelledby="find-job" className={panel}>
        <h2 id="find-job" className="text-xl font-extrabold text-ink">Find job</h2>
        <p className="mb-4 mt-1 text-sm text-ink-mute">Browse openings and visit the company behind each role.</p>
        {hydrated && (user ? <Openings query={query} /> : <Link className={action} href="/login">Log in to find a job</Link>)}
      </section>
      <section aria-labelledby="offer-job" className={panel}>
        <h2 id="offer-job" className="text-xl font-extrabold text-ink">Offer job</h2>
        <p className="mb-4 mt-1 text-sm text-ink-mute">Share an opportunity in a feed post. Include the role, location, and how to apply.</p>
        {hydrated && <Link className={action} href={user ? "/post" : "/login"}>
          {user ? "Write a job post" : "Log in to offer a job"}
        </Link>}
      </section>
    </div>
  );
}
