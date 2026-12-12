"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { apiUrl, authedFetch, readJsonResponse } from "../../api";
import { useKindredAuth } from "../app/kindred-provider";

export type Job = {
  id: string; title: string; location: string; company_name: string; company_slug: string;
  description: string; requirements: string; salary_range: string; work_mode: string;
  employment_type: string; shifts: string[]; status: string; created_at: string;
  owned: boolean; saved: boolean; applied: boolean; applicants: number;
};
export const modes = ["Remote", "Hybrid", "On-site"];
export const types = ["Full-time", "Part-time", "Contract"];
export const action = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60";
export const panel = "rounded-2xl border border-line bg-white p-5 shadow-card";
export const jobsRail = "hidden xl:sticky xl:top-[4.5rem] xl:col-start-2 xl:row-start-1 xl:row-span-2 xl:block";
export const field = "block min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm";
export const secondary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold hover:border-brand-600 disabled:opacity-60";
export const message = (e: unknown) => e instanceof Error ? e.message : "The request failed. Please try again.";

export async function jobsRequest<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await authedFetch(`${apiUrl}${path}`, {
    method, signal, cache: "no-store",
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const result = await readJsonResponse<T & { error?: string; message?: string }>(response);
  if (!response.ok) throw new Error(result.message || result.error || "Jobs could not be loaded.");
  return result;
}

export function board<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal) {
  return jobsRequest<T>(`/job-board${path === "/" ? "" : path}`, method, body, signal);
}

export function useBoard<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    board<T>(path, "GET", undefined, controller.signal).then(value => {
      if (!controller.signal.aborted) setData(value);
    }).catch(e => { if (!controller.signal.aborted) setError(message(e)); });
    return () => controller.abort();
  }, [path, version]);
  function reload() { setData(undefined); setError(""); setVersion(n => n + 1); }
  return { data, setData, error, reload };
}

export function Loading({ error, retry }: { error: string; retry: () => void }) {
  return <div className={`${panel} col-start-1`}><p role="status">{error || "Loading jobs..."}</p>
    {error && <button className={`${secondary} mt-3`} onClick={retry}>Try again</button>}</div>;
}
export function JobsGate({ children }: { children: React.ReactNode }) {
  const { hydrated, user, token } = useKindredAuth();
  if (!hydrated) return <p role="status">Loading session...</p>;
  if (!user || !token) return <div className={panel}><p className="mb-3">Sign in to browse openings or manage listings.</p><Link className={action} href="/login">Log in to Jobs</Link></div>;
  return <Fragment key={`${user.id}:${user.role}:${token}`}>{children}</Fragment>;
}
export function Chips({ values, value, change, label }: { values: string[]; value: string; change: (s: string) => void; label: string }) {
  return <div role="group" aria-label={label} className="flex gap-1.5">{values.map(v =>
    <button key={v} aria-pressed={v === value} onClick={() => change(v)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${v === value ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line bg-white"}`}>{v}</button>)}</div>;
}

export function JobHeader({ job }: { job: Job }) {
  return <div className="flex gap-3">
    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 font-extrabold text-brand-700">
      {job.company_name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase()}</span>
    <div className="min-w-0 break-words"><h2 className="text-lg font-extrabold"><Link href={`/jobs/${job.id}`} className="hover:underline">{job.title}</Link></h2>
      <Link className="text-sm text-ink-mute hover:underline" href={`/companies/${encodeURIComponent(job.company_slug)}`}>{job.company_name}</Link>
    </div></div>;
}
export function JobFacts({ job }: { job: Job }) {
  return <div className="mt-3 space-y-2"><p className="text-sm text-ink-mute">{[job.location, job.work_mode, job.employment_type].filter(Boolean).join(" · ")}</p>
    <div className="flex flex-wrap items-center gap-2">{job.salary_range && <strong className="text-sm">{job.salary_range}</strong>}
      {job.shifts.map(s => <span className="rounded-full bg-brand-50 px-2 py-1 text-xs text-brand-700" key={s}>{s}</span>)}</div>
  </div>;
}
