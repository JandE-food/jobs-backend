"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { BriefcaseBusiness, ChevronRight, FileText, LogOut, MapPin, Pencil, Settings, ShieldCheck, UserRound, UserPlus } from "lucide-react";
import { apiUrl, authedFetch } from "../../api";
import { useKindredAuth } from "../app/kindred-provider";
import { AvailabilityMatrix } from "../availability/AvailabilityMatrix";
import { Avatar } from "../primitives";
import type { ProfileWorkspace, ResumeWorkspace } from "../workspace-state";

type Post = { id: string; body: string; media: { kind: "video" | "image"; uri: string; alt?: string }[] };
const tabs = ["Posts", "Experience", "Portfolio"] as const;
const card = "rounded-2xl border border-line bg-white p-4 shadow-card";
const row = "flex w-full items-center gap-3 px-2 py-3 text-left text-[15px] font-bold hover:bg-canvas";

function MyPosts() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await authedFetch(`${apiUrl}/feed/posts`, { signal: controller.signal });
        if (!response.ok) throw new Error("Feed unavailable");
        const data = await response.json();
        if (!Array.isArray(data.posts)) throw new Error("Invalid feed");
        if (!controller.signal.aborted) setPosts(data.posts);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  if (failed || !posts?.length) return <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm font-bold" role="status">
    {failed ? "Your posts could not be loaded." : posts === null ? "Loading your posts..." : <>You have not posted yet. <Link className="text-brand-700 underline" href="/post">Create a post</Link></>}
  </div>;
  return <div className="space-y-3">{posts.map(post => <article key={post.id} className={card}>
    {post.body && <p className="whitespace-pre-wrap">{post.body}</p>}
    {post.media.map((m, i) => m.kind === "video"
      ? <video key={i} className="mt-2 max-h-80 rounded-xl" src={m.uri} controls preload="none" />
      : <img key={i} className="mt-2 max-h-80 rounded-xl object-contain" src={m.uri} alt={m.alt || "Post photo"} loading="lazy" />)}
  </article>)}</div>;
}

export function ProfileOverview({ profile, resume, name, onEdit, onToggle, onSignOut }: {
  profile: ProfileWorkspace; resume: ResumeWorkspace; name: string;
  onEdit: () => void; onToggle: () => void; onSignOut: () => void;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Posts");
  const { hydrated, user, token } = useKindredAuth();
  const checks = [
    { label: "Headline", done: Boolean(profile.headline) },
    { label: "Location", done: Boolean(profile.location) },
    { label: "Skills", done: Boolean(profile.skills.length) },
    { label: "Experience", done: Boolean(resume.experience.length) },
  ];
  const complete = checks.filter(c => c.done).length;
  const overview = <section className={card}>
    <h2 className="text-[13px] font-semibold text-ink-mute">Profile overview</h2>
    <p className="mt-1 text-[13px] text-ink-mute"><strong className="mr-2 text-3xl font-extrabold tracking-tight text-ink">{complete}/{checks.length}</strong>sections complete</p>
    <div className="my-3 flex h-3 gap-1" aria-hidden="true">{checks.map(c => <span key={c.label} className={`flex-1 rounded-full ${c.done ? "bg-brand-600" : "bg-canvas"}`} />)}</div>
    <ul className="space-y-1.5">{checks.map(c => <li key={c.label} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><span aria-hidden="true" className={`h-2 w-2 rounded-full ${c.done ? "bg-brand-600" : "bg-slate-300"}`} />{c.label}</span><strong>{c.done ? "Added" : "Not added"}</strong></li>)}</ul>
  </section>;
  const status = <button type="button" onClick={onToggle} aria-pressed={profile.openToWork} className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${profile.openToWork ? "bg-emerald-50 text-emerald-700" : "bg-canvas text-ink-mute"}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />{profile.openToWork ? "Open to work" : "Not open to work"}
  </button>;
  const avatar = <span className="inline-flex rounded-full bg-white p-1 shadow-card"><Avatar src={profile.avatarSrc} alt={name} size={80} /></span>;
  return <div className="mx-auto grid max-w-md gap-4 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_minmax(200px,28%)] lg:gap-5">
    <div className="space-y-4 lg:hidden">
      <header className="flex items-center justify-between"><h1 className="text-xl font-extrabold tracking-tight">My account</h1><button onClick={onEdit} aria-label="Edit profile" className="rounded-full p-2"><Pencil size={19} /></button></header>
      <div className="flex flex-col items-center pt-1 text-center">{avatar}<p className="mt-3 text-lg font-extrabold">{name}</p><p className="text-[13px] text-ink-mute">{profile.headline}</p>{status}</div>
      {overview}
      <Link href="/network" className="flex items-center justify-between gap-4 rounded-2xl bg-brand-700 p-4 text-white"><span><strong>Your network</strong><span className="mt-1 block text-[13px] text-brand-100">Discover people working in your field.</span></span><UserPlus size={36} /></Link>
    </div>
    {hydrated && user && token && <div className="min-w-0 lg:col-start-1 lg:row-start-2">
      <AvailabilityMatrix key={token} token={token} />
    </div>}
      <nav aria-label="Account" className="divide-y divide-line rounded-2xl border border-line bg-white px-2 py-1 shadow-card lg:hidden">
        <button onClick={onEdit} className={row}><UserRound className="h-10 w-10 rounded-full bg-brand-50 p-2.5 text-brand-600" />My account<ChevronRight size={16} className="ml-auto" /></button>
        {([{ href: "/resume", label: "My resume", icon: FileText }, { href: "/jobs", label: "Find roles", icon: BriefcaseBusiness }, { href: "/settings/privacy", label: "Security & privacy", icon: ShieldCheck }, { href: "/discovery-settings", label: "Discovery settings", icon: Settings }]).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={row}><Icon className="h-10 w-10 rounded-full bg-brand-50 p-2.5 text-brand-600" />{label}<ChevronRight size={16} className="ml-auto text-ink-faint" /></Link>)}
        <button onClick={onSignOut} className={`${row} text-rose-600`}><LogOut className="h-10 w-10 rounded-full bg-rose-50 p-2.5" />Sign out</button>
      </nav>
      <div className="hidden min-w-0 lg:col-start-1 lg:row-start-1 lg:block">
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <Image width={960} height={160} src="/reference/profile-cover.jpg" alt="" className="h-28 w-full object-cover" />
          <div className="px-5 pb-5">
            <div className="relative -mt-10 flex items-end justify-between">{avatar}<button className="mb-1 flex h-9 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold" onClick={onEdit}><Pencil size={14} />Edit profile</button></div>
            <h1 className="mt-3 text-xl font-extrabold">{name}</h1>
            <p className="mt-2 text-[15px] font-bold text-ink-soft">{profile.headline}</p>
            <div className="flex items-baseline gap-3 text-[13px] text-ink-mute">{profile.location && <span className="inline-flex items-center gap-1"><MapPin size={14} />{profile.location}</span>}{status}</div>
            <dl className="mt-4 flex gap-6 border-t border-line pt-4">{[[profile.skills.length,"Skills"],[resume.experience.length,"Roles"],[profile.portfolio.length,"Portfolio items"]].map(([n,label]) => <div key={label}><dt className="text-xs text-ink-mute">{label}</dt><dd className="text-lg font-extrabold">{n}</dd></div>)}</dl>
            <ul className="mt-3 flex flex-wrap gap-2">{profile.skills.map(s => <li key={s} className="rounded-full bg-canvas px-3 py-1.5 text-xs font-bold">{s}</li>)}</ul>
          </div>
        </section>
      </div>
      <div className="hidden min-w-0 lg:col-start-1 lg:row-start-3 lg:block">
        <div className="mb-4 flex gap-1.5">{tabs.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`h-8 rounded-full border px-3.5 text-xs font-bold ${tab === t ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-ink-soft"}`}>{t}</button>)}</div>
        {tab === "Posts" ? <MyPosts /> : tab === "Experience" ? <div className="space-y-3">{resume.experience.length ? resume.experience.map((e,i) => <article key={i} className={card}><strong>{e.role}</strong><p className="text-sm text-ink-mute">{e.company} · {e.period}</p><p className="mt-2 text-sm">{e.impact}</p></article>) : <Link className={`${card} block`} href="/resume">Add experience to your resume</Link>}</div> : <div className="space-y-3">{profile.portfolio.length ? profile.portfolio.map(p => <article key={p.id} className={card}>{p.type === "video" ? <video src={p.src} controls className="max-h-72" /> : <img src={p.src} alt={p.title} className="max-h-72" />}<strong>{p.title}</strong></article>) : <button className={card} onClick={onEdit}>Add your first portfolio item</button>}</div>}
      </div>
      <aside className="hidden space-y-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:block">{overview}<Link className={`${card} block font-bold text-brand-700`} href="/jobs">Explore roles <ChevronRight size={16} className="inline" /></Link></aside>
  </div>;
}
