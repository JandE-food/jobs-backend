"use client";

import Link from "next/link";
import { Bookmark, MapPin, Search, SlidersHorizontal, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { board, jobsRail, Loading, message, useBoard, type Job } from "./board";

const modes = ["All", "Remote", "Hybrid", "On-site"] as const;
const types = ["All types", "Full-time", "Part-time", "Contract"] as const;
const sorts = ["Best match", "Newest", "Salary"] as const;

function companyInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function postedLabel(createdAt: string) {
  const date = new Date(createdAt);
  const diffHours = Math.max(1, Math.round((Date.now() - date.getTime()) / 36e5));
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function annualPay(salaryRange: string) {
  const compact = salaryRange.replace(/,/g, "");
  const match = compact.match(/(\d+(?:\.\d+)?)\s*(k)?/i);
  if (!match) return 0;
  const base = Number(match[1]) * (match[2] ? 1000 : 1);
  if (/\bhour\b/i.test(compact)) return base * 2080;
  if (/\bday\b/i.test(compact)) return base * 260;
  return base;
}

function matchPercent(job: Job, skills: string[]) {
  if (!skills.length) return 84;
  const haystack = `${job.title} ${job.description} ${job.requirements}`.toLowerCase();
  const matches = skills.filter((skill) => haystack.includes(skill)).length;
  return Math.max(62, Math.min(98, 62 + matches * 12));
}

function jobTags(job: Job) {
  return [job.work_mode, job.employment_type, ...job.shifts]
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
    .slice(0, 3);
}

export function JobActions({
  job,
  detail,
  update,
}: {
  job: Job;
  detail?: boolean;
  update: (patch: Partial<Job>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function mutate(apply: boolean) {
    setBusy(true);
    setError("");
    try {
      await board(`/${job.id}/${apply ? "apply" : "save"}`, !apply && job.saved ? "DELETE" : "PUT");
      update(apply ? { applied: true, applicants: job.applicants + 1 } : { saved: !job.saved });
    } catch (issue) {
      setError(message(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {detail ? (
        !job.owned ? (
          <button
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            disabled={busy || job.applied || job.status !== "published"}
            onClick={() => void mutate(true)}
          >
            {job.applied
              ? "Application submitted"
              : job.status === "published"
                ? "Apply with BEJELI profile"
                : "Not accepting applications"}
          </button>
        ) : null
      ) : (
        <Link
          href={`/jobs/${job.id}`}
          className={`ml-auto h-9 rounded-full px-4 text-sm font-bold leading-9 transition-colors duration-150 ${
            job.applied ? "bg-canvas text-ink-soft" : "bg-brand-600 text-white hover:bg-brand-700"
          }`}
        >
          {job.applied ? "Applied" : "View role"}
        </Link>
      )}
      {(job.status === "published" || job.saved) && (
        <button
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold hover:border-brand-600 disabled:opacity-60"
          disabled={busy}
          aria-pressed={job.saved}
          onClick={() => void mutate(false)}
        >
          <Bookmark className={`size-4 ${job.saved ? "fill-current" : ""}`} />
          {job.saved ? "Saved" : "Save role"}
        </button>
      )}
      {error ? (
        <p className="basis-full text-sm font-semibold text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function JobCard({
  job,
  skills,
  onUpdate,
}: {
  job: Job;
  skills: string[];
  onUpdate: (patch: Partial<Job>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggleSave() {
    setBusy(true);
    setError("");
    try {
      await board(`/${job.id}/save`, job.saved ? "DELETE" : "PUT");
      onUpdate({ saved: !job.saved });
    } catch (issue) {
      setError(message(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-card transition-colors duration-150 hover:border-brand-200">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-50 font-extrabold text-brand-700">
          {companyInitials(job.company_name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-extrabold leading-tight text-ink">
            <Link href={`/jobs/${job.id}`} className="hover:underline">
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-[13px] text-ink-mute">
            {job.company_name} · {postedLabel(job.created_at)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void toggleSave()}
          disabled={busy}
          aria-label={job.saved ? `Remove ${job.title} from saved` : `Save ${job.title}`}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
            job.saved ? "text-brand-700" : "text-ink-mute hover:bg-canvas"
          }`}
        >
          <Bookmark className={`h-5 w-5 ${job.saved ? "fill-current" : ""}`} />
        </button>
      </div>

      <dl className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-ink-faint" />
          <dt className="sr-only">Location</dt>
          <dd>
            {job.location} · {job.work_mode}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Salary</dt>
          <dd className="font-bold text-ink">{job.salary_range}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <Users className="h-4 w-4 text-ink-faint" />
          <dt className="sr-only">Applicants</dt>
          <dd>{job.applicants} applied</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-extrabold text-brand-700">
          {matchPercent(job, skills)}% match
        </span>
        {jobTags(job).map((tag) => (
          <span
            key={`${job.id}-${tag}`}
            className="rounded-full border border-line px-2.5 py-1 text-[11px] font-bold text-ink-soft"
          >
            {tag}
          </span>
        ))}
        <Link
          href={`/jobs/${job.id}`}
          className={`ml-auto h-9 rounded-full px-4 text-sm font-bold leading-9 transition-colors duration-150 ${
            job.applied ? "bg-canvas text-ink-soft" : "bg-brand-600 text-white hover:bg-brand-700"
          }`}
        >
          {job.applied ? "Applied" : "View role"}
        </Link>
      </div>

      {error ? (
        <p className="mt-3 text-sm font-semibold text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </article>
  );
}

export function FindJobs({
  initialQuery,
  focusSearch,
}: {
  initialQuery: string;
  focusSearch: boolean;
}) {
  const { data, setData, error, reload } = useBoard<{ jobs: Job[]; skills: string[] }>("/");
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<(typeof modes)[number]>("All");
  const [type, setType] = useState<(typeof types)[number]>("All types");
  const [sort, setSort] = useState<(typeof sorts)[number]>("Best match");

  const skills = useMemo(
    () =>
      (data?.skills ?? [])
        .filter((skill): skill is string => typeof skill === "string" && skill.trim().length > 0)
        .map((skill) => skill.trim().toLowerCase()),
    [data?.skills],
  );

  const visible = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const matches = [...data.jobs].filter(
      (job) =>
        (mode === "All" || job.work_mode === mode) &&
        (type === "All types" || job.employment_type === type) &&
        (!q ||
          [job.title, job.company_name, job.location, job.requirements, job.description, ...job.shifts]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );

    if (sort === "Best match") {
      matches.sort((a, b) => matchPercent(b, skills) - matchPercent(a, skills));
    } else if (sort === "Salary") {
      matches.sort((a, b) => annualPay(b.salary_range) - annualPay(a.salary_range));
    } else {
      matches.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return matches;
  }, [data, mode, query, skills, sort, type]);

  if (!data) {
    return <Loading error={error} retry={reload} />;
  }

  const savedCount = data.jobs.filter((job) => job.saved).length;
  const appliedCount = data.jobs.filter((job) => job.applied).length;

  return (
    <>
      <section className="col-start-1 min-w-0">
        <div className="sticky top-14 z-20 -mx-1 mb-4 space-y-2 bg-canvas/95 px-1 py-2 backdrop-blur">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <label htmlFor="job-search" className="sr-only">
              Search jobs
            </label>
            <input
              id="job-search"
              type="search"
              autoFocus={focusSearch}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, company or skill"
              className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm placeholder:text-ink-faint focus:border-brand-300 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {modes.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMode(option)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                  mode === option
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-line bg-white"
                }`}
              >
                {option}
              </button>
            ))}
            <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
            {types.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setType(option)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                  type === option
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-line bg-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-mute" role="status">
              <span className="font-extrabold text-ink">{visible.length}</span> roles matched to
              your profile
            </p>
            <div className="flex items-center gap-1.5 text-ink-mute">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <label htmlFor="job-sort" className="sr-only">
                Sort results
              </label>
              <select
                id="job-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as (typeof sorts)[number])}
                className="h-8 rounded-full border border-line bg-white px-2 text-[12px] font-bold text-ink focus:outline-none"
              >
                {sorts.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {!visible.length ? (
          <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
            <p className="text-sm font-extrabold text-ink">
              {data.jobs.length ? "No roles match those filters" : "No published openings yet"}
            </p>
            <p className="mt-1 text-sm text-ink-mute">
              {data.jobs.length
                ? "Try clearing a filter or widening your search."
                : "New roles will appear here as soon as companies publish them."}
            </p>
            {data.jobs.length ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setMode("All");
                  setType("All types");
                }}
                className="mt-4 h-9 rounded-full bg-brand-600 px-4 text-sm font-bold text-white transition-colors duration-150 hover:bg-brand-700"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                skills={skills}
                onUpdate={(patch) =>
                  setData((current) =>
                    current
                      ? {
                          ...current,
                          jobs: current.jobs.map((entry) =>
                            entry.id === job.id ? { ...entry, ...patch } : entry,
                          ),
                        }
                      : current,
                  )
                }
              />
            ))}
          </div>
        )}
      </section>

      <aside className={`${jobsRail} space-y-4`}>
        <section aria-label="Job alerts" className="rounded-2xl border border-line bg-white p-4 shadow-card">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            Job alerts
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-mute">
            New matches land in your Activity tab as companies publish roles that fit your profile.
          </p>
          <button
            type="button"
            className="mt-3 h-9 w-full rounded-full bg-brand-600 text-sm font-bold text-white transition-colors duration-150 hover:bg-brand-700"
          >
            Create an alert
          </button>
        </section>

        <section aria-label="Your job search" className="rounded-2xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-extrabold text-ink">Your job search</h2>
          <ul className="mt-2 space-y-1.5 text-[13px]">
            <li className="flex justify-between">
              <Link href="/jobs" className="text-ink-mute hover:text-brand-700">
                All roles
              </Link>
              <span className="font-extrabold text-ink">{data.jobs.length}</span>
            </li>
            <li className="flex justify-between">
              <Link href="/jobs" className="text-ink-mute hover:text-brand-700">
                Saved roles
              </Link>
              <span className="font-extrabold text-ink">{savedCount}</span>
            </li>
            <li className="flex justify-between">
              <Link href="/jobs" className="text-ink-mute hover:text-brand-700">
                Applications
              </Link>
              <span className="font-extrabold text-ink">{appliedCount}</span>
            </li>
          </ul>
        </section>
      </aside>
    </>
  );
}
