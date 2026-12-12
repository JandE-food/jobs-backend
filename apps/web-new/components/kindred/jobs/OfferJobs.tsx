"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckCircle2,
  Eye,
  MapPin,
  Moon,
  Pause,
  Play,
  Plus,
  Sunrise,
  Sun,
  Users,
  XCircle,
} from "lucide-react";
import { board, jobsRail, Loading, message, useBoard, type Job } from "./board";

type Company = {
  id: string;
  name: string;
};

type ListingStatus = "All" | "Live" | "Paused" | "Closed";

const filters: ListingStatus[] = ["All", "Live", "Paused", "Closed"];
const workModes = ["On-site", "Hybrid", "Remote"] as const;
const jobTypes = ["Full-time", "Part-time", "Contract"] as const;
const payUnits = ["hour", "day", "year"] as const;
const statusLabel: Record<Job["status"], Exclude<ListingStatus, "All">> = {
  published: "Live",
  paused: "Paused",
  closed: "Closed",
};
const shiftOptions = [
  { id: "Morning", label: "Morning", time: "6–12", icon: Sunrise },
  { id: "Late", label: "Late", time: "12–18", icon: Sun },
  { id: "Night", label: "Night", time: "18–6", icon: Moon },
] as const;

function inputClass(invalid = false) {
  return `h-11 w-full rounded-xl border bg-white px-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none ${
    invalid ? "border-rose-300 focus:border-rose-400" : "border-line focus:border-brand-300"
  }`;
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-bold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-[12px] font-semibold text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AddCompany({ created }: { created: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await board("/companies", "POST", { name: form.get("name"), slug: form.get("slug") });
      created();
    } catch (issue) {
      setError(message(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
      <h3 className="text-base font-extrabold text-ink">Set up your company</h3>
      <p className="mt-0.5 text-[13px] text-ink-mute">
        Add a company first so your roles publish under the right business profile.
      </p>

      <div className="mt-4 space-y-4">
        <Field id="company-name" label="Company name">
          <input id="company-name" name="name" required maxLength={180} className={inputClass()} />
        </Field>

        <Field id="company-slug" label="Company URL slug">
          <input
            id="company-slug"
            name="slug"
            required
            maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="acme-ltd"
            className={inputClass()}
          />
        </Field>
      </div>

      {error ? (
        <p className="mt-3 text-sm font-semibold text-rose-600" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 h-11 rounded-full bg-brand-600 px-5 text-sm font-bold text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "Creating..." : "Create company"}
      </button>
    </form>
  );
}

function PostRole({
  companies,
  cancel,
  published,
}: {
  companies: Company[];
  cancel: () => void;
  published: (title: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [workMode, setWorkMode] = useState<(typeof workModes)[number]>("On-site");
  const [type, setType] = useState<(typeof jobTypes)[number]>("Part-time");
  const [pay, setPay] = useState("");
  const [unit, setUnit] = useState<(typeof payUnits)[number]>("hour");
  const [description, setDescription] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState(companies[0]?.id ?? "");
  const [selectedShifts, setSelectedShifts] = useState<string[]>(["Morning"]);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const errors = {
    company: !selectedCompanyId ? "Choose a company" : "",
    title: !title.trim() ? "Add a job title" : "",
    location: !location.trim() ? "Add where the work happens" : "",
    pay: !pay.trim() || Number.isNaN(Number(pay)) ? "Enter pay as a number" : "",
  };
  const hasErrors = Object.values(errors).some(Boolean);

  function toggleShift(value: string) {
    setSelectedShifts((current) =>
      current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value],
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors || !selectedShifts.length) return;

    setBusy(true);
    setError("");
    try {
      const amount = Number(pay).toLocaleString("en-GB", { maximumFractionDigits: 2 });
      await board("/", "POST", {
        companyId: Number(selectedCompanyId),
        title: title.trim(),
        location: location.trim(),
        salary: `£${amount} / ${unit}`,
        description: description.trim(),
        requirements: "",
        mode: workMode,
        type,
        shifts: selectedShifts,
      });
      published(title.trim());
    } catch (issue) {
      setError(message(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
      <h3 className="text-base font-extrabold text-ink">Post a new role</h3>
      <p className="mt-0.5 text-[13px] text-ink-mute">
        Goes live instantly to candidates matched on skills and shift availability.
      </p>

      <div className="mt-4 space-y-4">
        {companies.length > 1 ? (
          <Field id="job-company" label="Company" error={submitted ? errors.company : ""}>
            <select
              id="job-company"
              value={selectedCompanyId}
              onChange={(event) => setSelectedCompanyId(event.target.value)}
              className={inputClass(submitted && !!errors.company)}
            >
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <Field id="job-title" label="Job title" error={submitted ? errors.title : ""}>
          <input
            id="job-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Night Warehouse Operative"
            className={inputClass(submitted && !!errors.title)}
          />
        </Field>

        <Field id="job-location" label="Location" error={submitted ? errors.location : ""}>
          <input
            id="job-location"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Town or postcode"
            className={inputClass(submitted && !!errors.location)}
          />
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-bold text-ink">Work setting</legend>
          <div className="flex flex-wrap gap-1.5">
            {workModes.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setWorkMode(option)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                  workMode === option
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-line bg-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-bold text-ink">Contract</legend>
          <div className="flex flex-wrap gap-1.5">
            {jobTypes.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setType(option)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                  type === option
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-line bg-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <Field id="job-pay" label="Pay" error={submitted ? errors.pay : ""}>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-mute">
                £
              </span>
              <input
                id="job-pay"
                inputMode="decimal"
                value={pay}
                onChange={(event) => setPay(event.target.value)}
                placeholder="13.50"
                className={`${inputClass(submitted && !!errors.pay)} pl-7`}
              />
            </div>
            <label htmlFor="job-pay-unit" className="sr-only">
              Pay period
            </label>
            <select
              id="job-pay-unit"
              value={unit}
              onChange={(event) => setUnit(event.target.value as (typeof payUnits)[number])}
              className="h-11 rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink focus:border-brand-300 focus:outline-none"
            >
              {payUnits.map((value) => (
                <option key={value} value={value}>
                  per {value}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-bold text-ink">Shifts needed</legend>
          <div className="grid grid-cols-3 gap-2">
            {shiftOptions.map((shift) => {
              const Icon = shift.icon;
              const active = selectedShifts.includes(shift.id);
              return (
                <button
                  key={shift.id}
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => toggleShift(shift.id)}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 transition-colors duration-150 ${
                    active
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-line text-ink-soft hover:border-brand-200"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="text-[12px] font-extrabold">{shift.label}</span>
                  <span className="whitespace-nowrap text-[10px] font-semibold opacity-75">
                    {shift.time}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-ink-faint">
            Candidates whose availability overlaps these shifts are shown first.
          </p>
        </fieldset>

        <Field id="job-description" label="Description (optional)">
          <textarea
            id="job-description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What the day looks like, who they will work with, what you need."
            className="w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-brand-300 focus:outline-none"
          />
        </Field>
      </div>

      {error ? (
        <p className="mt-3 text-sm font-semibold text-rose-600" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={cancel}
          className="h-11 rounded-full border border-line px-5 text-sm font-bold text-ink transition-colors duration-150 hover:bg-canvas"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="h-11 flex-1 rounded-full bg-brand-600 text-sm font-bold text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-60"
        >
          {busy ? "Publishing..." : "Publish role"}
        </button>
      </div>
    </form>
  );
}

function Applicants({ id }: { id: string }) {
  const {
    data,
    error,
    reload,
  } = useBoard<{ applicants: { full_name: string | null; created_at: string }[] }>(`/${id}/applicants`);

  if (!data) {
    return <Loading error={error} retry={reload} />;
  }

  return (
    <section className="mt-3 border-t border-line pt-3">
      <h4 className="font-bold">Applicants</h4>
      {!data.applicants.length ? (
        <p className="text-sm text-ink-mute">No applications yet.</p>
      ) : (
        <ul className="divide-y">
          {data.applicants.map((applicant, index) => (
            <li className="flex justify-between gap-2 py-2 text-sm" key={`${applicant.created_at}-${index}`}>
              <span>{applicant.full_name || "Name not provided"}</span>
              <time>{new Date(applicant.created_at).toLocaleDateString()}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ListingCard({
  job,
  onStatusChange,
}: {
  job: Job;
  onStatusChange: (status: Job["status"]) => void;
}) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closed = job.status === "closed";

  async function changeStatus(nextStatus: Job["status"]) {
    setBusy(true);
    setError("");
    try {
      await board(`/${job.id}/status`, "PATCH", { status: nextStatus });
      onStatusChange(nextStatus);
    } catch (issue) {
      setError(message(issue));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`rounded-2xl border border-line bg-white p-4 shadow-card ${closed ? "opacity-70" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-extrabold leading-tight text-ink">{job.title}</h3>
          <p className="mt-1 flex items-center gap-1 truncate text-[13px] text-ink-mute">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {job.location} · {job.work_mode} · {job.employment_type}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
            job.status === "published"
              ? "bg-emerald-50 text-emerald-700"
              : job.status === "paused"
                ? "bg-amber-50 text-amber-700"
                : "bg-canvas text-ink-faint"
          }`}
        >
          {statusLabel[job.status]}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[13px] font-extrabold text-ink">{job.salary_range}</span>
        {job.shifts.length ? <span className="mx-1 h-4 w-px bg-line" aria-hidden="true" /> : null}
        {job.shifts.map((shift) => {
          const meta = shiftOptions.find((entry) => entry.id === shift);
          return (
            <span key={`${job.id}-${shift}`} className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-bold text-ink-soft">
              {meta ? `${meta.label} ${meta.time}` : shift}
            </span>
          );
        })}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
        <div>
          <dt className="flex items-center gap-1 text-[11px] text-ink-mute">
            <Users className="h-3 w-3" aria-hidden="true" />
            Applicants
          </dt>
          <dd className="text-base font-extrabold text-ink tabular-nums">{job.applicants}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-mute">New</dt>
          <dd className="text-base font-extrabold text-brand-600 tabular-nums">
            {job.status === "published" ? job.applicants : 0}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-[11px] text-ink-mute">
            <Eye className="h-3 w-3" aria-hidden="true" />
            Views
          </dt>
          <dd className="text-base font-extrabold text-ink tabular-nums">
            {Math.max(job.applicants, job.status === "published" ? 1 : 0)}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          aria-expanded={reviewOpen}
          onClick={() => setReviewOpen((current) => !current)}
          className="h-9 flex-1 rounded-full bg-brand-600 text-center text-sm font-bold leading-9 text-white transition-colors duration-150 hover:bg-brand-700"
        >
          Review applicants
        </button>
        {!closed ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => void changeStatus(job.status === "published" ? "paused" : "published")}
              aria-label={job.status === "published" ? "Pause listing" : "Resume listing"}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-soft transition-colors duration-150 hover:bg-canvas disabled:opacity-60"
            >
              {job.status === "published" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void changeStatus("closed")}
              aria-label="Close listing"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-soft transition-colors duration-150 hover:border-rose-200 hover:text-rose-600 disabled:opacity-60"
            >
              <XCircle className="h-4 w-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void changeStatus("published")}
            className="h-9 rounded-full border border-line px-4 text-sm font-bold text-ink transition-colors duration-150 hover:bg-canvas disabled:opacity-60"
          >
            Reopen
          </button>
        )}
      </div>

      {error ? (
        <p className="mt-2 text-sm font-semibold text-rose-600" role="alert">
          {error}
        </p>
      ) : null}

      {reviewOpen ? <Applicants id={job.id} /> : null}
      <p className="mt-2 text-[11px] text-ink-faint">
        Posted {new Date(job.created_at).toLocaleDateString()}
      </p>
    </article>
  );
}

export function OfferJobs() {
  const { data, setData, error, reload } = useBoard<{ jobs: Job[]; companies: Company[] }>("/mine");
  const [formOpen, setFormOpen] = useState<boolean | undefined>();
  const [filter, setFilter] = useState<ListingStatus>("All");
  const [published, setPublished] = useState<string | null>(null);

  useEffect(() => {
    if (!published) return;
    const timeout = window.setTimeout(() => setPublished(null), 2600);
    return () => window.clearTimeout(timeout);
  }, [published]);

  const totals = useMemo(() => {
    if (!data) return { live: 0, applicants: 0, fresh: 0, views: 0 };
    const live = data.jobs.filter((job) => job.status === "published").length;
    const applicants = data.jobs.reduce((total, job) => total + job.applicants, 0);
    const fresh = data.jobs.filter(
      (job) => Date.now() - new Date(job.created_at).getTime() < 7 * 24 * 60 * 60 * 1000,
    ).length;
    return { live, applicants, fresh, views: Math.max(live, applicants) };
  }, [data]);

  if (!data) {
    return <Loading error={error} retry={reload} />;
  }

  const visible = data.jobs.filter((job) => filter === "All" || statusLabel[job.status] === filter);

  return (
    <>
      <section className="col-start-1 min-w-0 space-y-4">
        {!data.companies.length ? (
          <AddCompany created={reload} />
        ) : formOpen ?? !data.jobs.length ? (
          <PostRole
            companies={data.companies}
            cancel={() => setFormOpen(false)}
            published={(title) => {
              setFormOpen(false);
              setFilter("All");
              setPublished(title);
              reload();
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setFormOpen(true);
              setPublished(null);
            }}
            className="flex w-full items-center gap-4 rounded-2xl bg-brand-700 p-4 text-left text-white transition-colors duration-150 hover:bg-brand-800"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Plus className="h-5 w-5" strokeWidth={2.6} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-extrabold">Post a role</span>
              <span className="block text-[13px] text-brand-100">
                Shift work, part-time or full-time — live in two minutes.
              </span>
            </span>
          </button>
        )}

        {published ? (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            “{published}” is live and being matched to candidates.
          </p>
        ) : null}

        <section aria-labelledby="listings-title">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="listings-title" className="text-base font-extrabold text-ink">
              Your listings <span className="text-ink-faint">· {data.jobs.length}</span>
            </h2>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {filters.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold ${
                    filter === value
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-line bg-white"
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          {!visible.length ? (
            <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
              <p className="text-sm font-extrabold text-ink">
                {data.jobs.length ? `No ${filter.toLowerCase()} listings` : "You have not posted a role yet"}
              </p>
              <p className="mt-1 text-sm text-ink-mute">
                {data.jobs.length
                  ? "Switch the filter to see your other roles."
                  : "Post your first role and matched candidates will start applying."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((job) => (
                <ListingCard
                  key={job.id}
                  job={job}
                  onStatusChange={(status) =>
                    setData((current) =>
                      current
                        ? {
                            ...current,
                            jobs: current.jobs.map((entry) =>
                              entry.id === job.id ? { ...entry, status } : entry,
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
      </section>

      <aside className={`${jobsRail} space-y-4`}>
        <section aria-label="Hiring overview" className="rounded-2xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-extrabold text-ink">Hiring overview</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {[
              ["Live roles", totals.live],
              ["Applicants", totals.applicants],
              ["New this week", totals.fresh],
              ["Total views", totals.views],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="text-xl font-extrabold text-ink tabular-nums">{value}</dd>
                <dt className="text-[11px] text-ink-mute">{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section aria-label="Hiring tip" className="rounded-2xl border border-line bg-white p-4 shadow-card">
          <h2 className="text-sm font-extrabold text-ink">Fill shifts faster</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-mute">
            Roles that list exact shifts get more relevant applicants because candidates only see
            you when their availability overlaps.
          </p>
        </section>
      </aside>
    </>
  );
}
