"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JobActions } from "./FindJobs";
import { JobFacts, JobHeader, JobsGate, Loading, panel, useBoard, type Job } from "./board";

function Detail({ id }: { id: string }) {
  const { data: job, setData, error, reload } = useBoard<Job>(`/${encodeURIComponent(id)}`);
  if (!job) return <Loading error={error} retry={reload}/>;
  return <><article className={`${panel} space-y-5`} aria-label={job.title}>
    <JobHeader job={job}/><JobFacts job={job}/>
    <div className="flex flex-wrap gap-4 border-y border-line py-3 text-sm text-ink-mute"><time dateTime={job.created_at}>Posted {new Date(job.created_at).toLocaleDateString()}</time>
      <span>{job.applicants} applicants</span></div>
    {job.description && <section><h2 className="font-bold">About the role</h2><p className="mt-2 whitespace-pre-line break-words">{job.description}</p></section>}
    {job.requirements && <section><h2 className="font-bold">What they are looking for</h2><p className="mt-2 whitespace-pre-line break-words">{job.requirements}</p></section>}
    </article><div className="sticky bottom-20 rounded-2xl border border-line bg-white px-4 pb-4 shadow-card lg:bottom-4">
      {job.owned && <Link className="mt-4 inline-block font-bold text-brand-700" href="/jobs?mode=offer">Manage your listing</Link>}
      <JobActions job={job} detail update={patch => setData(j => j && ({ ...j, ...patch }))}/>
    </div></>;
}
export function JobDetail({ id }: { id: string }) {
  return <main className="mx-auto max-w-2xl space-y-4"><Link className="inline-flex items-center gap-2 text-sm font-bold" href="/jobs"><ArrowLeft className="size-4"/>All jobs</Link>
    <JobsGate><Detail key={id} id={id}/></JobsGate></main>;
}
