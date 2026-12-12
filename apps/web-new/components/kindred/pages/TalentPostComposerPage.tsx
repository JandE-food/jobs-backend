"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";

import { apiUrl, authedFetch, readJsonResponse } from "../../api";
import { useKindredAuth } from "../app/kindred-provider";
import {
  ImageIcon,
  SparklesIcon,
  VideoIcon,
} from "../icons";
import { Avatar, Button, Card } from "../primitives";
import {
  getStoredProfileWorkspace,
  getStoredResumeWorkspace,
  readFileAsDataUrl,
  type ProfileWorkspace,
  type ResumeWorkspace,
} from "../workspace-state";

type FeedMode = "Work" | "Showcase" | "Local";

type ComposerMedia = {
  id: string;
  type: "image" | "video";
  src: string;
  alt: string;
  name: string;
};

type SyncedFeedPost = {
  id: string;
  channel: FeedMode;
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  edited: boolean;
  authorName: string;
  authorTitle: string;
  authorLocation: string;
  authorAvatarUri?: string;
  media: Array<{
    kind: "image" | "video";
    uri: string;
    alt?: string;
    fileName?: string;
  }>;
};

type BillingSummary = {
  entitlements?: {
    active?: boolean;
  };
};

type SubscriptionPrompt = {
  title: string;
  copy: string;
};

function buildCurrentAuthor(profile: ProfileWorkspace) {
  const normalizedName = profile.fullName.trim();

  return {
    id:
      normalizedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "current-user",
    name: normalizedName || "Your profile",
    title: profile.headline.trim() || "Member",
    company: profile.openToWork ? "Open to work" : "Private profile",
    location: profile.location.trim() || "Location pending",
    avatar: profile.avatarSrc || "",
  };
}

function buildAiDraft(resume: ResumeWorkspace) {
  const preferredRole = resume.preferredRoles[0] ?? "new opportunities";
  return `Professional update: I am currently focused on ${resume.skills
    .slice(0, 3)
    .join(", ")} and open to ${preferredRole.toLowerCase()} conversations. ${resume.availabilityNote}`;
}

function SubscriptionPromptModal({
  prompt,
  onClose,
}: {
  prompt: SubscriptionPrompt;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 px-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={prompt.title}
        className="w-full max-w-sm rounded-[1.6rem] bg-white p-5 shadow-[0_24px_60px_rgba(15,23,42,0.22)]"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
          Subscription required
        </p>
        <h2 className="mt-2 text-xl font-bold text-slate-950">{prompt.title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">{prompt.copy}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/pricing"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-slate-950 px-5 text-sm font-bold text-white"
          >
            View plans
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-slate-100 px-5 text-sm font-bold text-slate-700"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

async function upsertSyncedFeedPost(token: string, post: SyncedFeedPost) {
  const response = await fetch(`${apiUrl}/feed/posts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ post }),
  });

  if (!response.ok) {
    const payload = await readJsonResponse<{ message?: string }>(response);
    throw new Error(
      payload.message ??
        (response.status === 413
          ? "Your photo is too large to post right now. Try a smaller image."
          : "Unable to publish your post right now."),
    );
  }
}

export function TalentPostComposerPage() {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const { token, user, hydrated } = useKindredAuth();
  const profile = useMemo(
    () =>
      getStoredProfileWorkspace({
        userId: user?.id,
        userFullName: user?.fullName,
        userEmail: user?.email,
      }),
    [user?.email, user?.fullName, user?.id],
  );
  const resume = useMemo(
    () =>
      getStoredResumeWorkspace({
        userId: user?.id,
        userFullName: user?.fullName,
        userEmail: user?.email,
      }),
    [user?.email, user?.fullName, user?.id],
  );
  const author = useMemo(() => buildCurrentAuthor(profile), [profile]);
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<ComposerMedia[]>([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [billingSummary, setBillingSummary] = useState<BillingSummary | null>(null);
  const [subscriptionPrompt, setSubscriptionPrompt] = useState<SubscriptionPrompt | null>(null);
  const channel: FeedMode = "Work";

  useEffect(() => {
    if (!user || !token) {
      setBillingSummary(null);
      return;
    }

    let active = true;

    authedFetch(`${apiUrl}/billing/subscription`)
      .then(async (response) => {
        const payload = await readJsonResponse<BillingSummary & { error?: string }>(response);

        if (!response.ok || !active) {
          return;
        }

        setBillingSummary(payload);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [token, user?.id]);

  function openSubscriptionPrompt(featureLabel: string) {
    setSubscriptionPrompt({
      title: `Subscribe to use ${featureLabel}`,
      copy: `${featureLabel} is available to subscribed users only. Choose a BEJELI plan to unlock this feature on your post page.`,
    });
  }

  function handleVideoPickerClick() {
    if (billingSummary && !billingSummary.entitlements?.active) {
      openSubscriptionPrompt("video uploads");
      return;
    }

    videoInputRef.current?.click();
  }

  function handleAiDraftClick() {
    if (billingSummary && !billingSummary.entitlements?.active) {
      openSubscriptionPrompt("AI draft");
      return;
    }

    setBody(buildAiDraft(resume));
    setStatusMessage("AI draft prepared for your feed post.");
  }

  async function handleMediaUpload(
    event: ChangeEvent<HTMLInputElement>,
    mediaType: ComposerMedia["type"],
  ) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) {
      return;
    }

    setPreparing(true);
    setStatusMessage("Preparing media...");

    try {
      const nextMedia = await Promise.all(
        files.map(async (file, index) => ({
          id: `${mediaType}-${Date.now()}-${index}`,
          type: mediaType,
          src: await readFileAsDataUrl(file),
          alt: file.name,
          name: file.name,
        })),
      );

      setMedia((current) => [...current, ...nextMedia]);
      setStatusMessage(`${nextMedia.length} ${mediaType === "image" ? "image" : "video"} item(s) ready.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to prepare your media.");
    } finally {
      setPreparing(false);
    }
  }

  async function handlePublish() {
    const normalized = body.trim();

    if (!token) {
      setStatusMessage("Log in again before posting.");
      return;
    }

    if (!normalized && !media.length) {
      setStatusMessage("Add text, a photo, or a video before posting.");
      return;
    }

    const nextPost: SyncedFeedPost = {
      id: `post-${crypto.randomUUID()}`,
      channel,
      body: normalized,
      tags: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      edited: false,
      authorName: author.name,
      authorTitle: author.title,
      authorLocation: author.location,
      authorAvatarUri: author.avatar,
      media: media.map((item) => ({
        kind: item.type,
        uri: item.src,
        alt: item.alt,
        fileName: item.name,
      })),
    };

    setBusy(true);
    setStatusMessage("");

    try {
      await upsertSyncedFeedPost(token, nextPost);
      router.push("/");
      router.refresh();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to publish your post.");
    } finally {
      setBusy(false);
    }
  }

  if (!hydrated) return <p role="status">Loading composer...</p>;
  if (!user || !token) return (
    <Card className="mx-auto max-w-lg p-6">
      <h1 className="text-xl font-bold">New post</h1>
      <p className="mt-2"><Link href="/login" className="font-semibold text-brand-700 underline">Sign in</Link> to share with the feed.</p>
    </Card>
  );

  return (
    <div className="mx-auto w-full max-w-xl py-3">
        <Card className="p-4 sm:p-6">
          <header className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-3">
            <Link href="/" className="text-sm text-ink-mute hover:underline">Cancel</Link>
            <h1 className="text-lg font-bold text-ink">New post</h1>
            <Button onClick={() => void handlePublish()} disabled={busy || preparing || (!body.trim() && !media.length)}>
              {busy ? "Posting..." : "Post"}
            </Button>
          </header>
          <div className="flex items-start gap-3">
            <Avatar src={author.avatar} alt={author.name} size={48} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{author.name}</p>
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
                    Shared feed
                  </p>
                </div>
              </div>
            </div>
          </div>
              <textarea
                aria-label="Post text"
                disabled={busy}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={5}
                placeholder="What's happening at work?"
                className="mt-4 min-h-32 w-full resize-y rounded-lg bg-white px-2 py-2 text-lg leading-relaxed text-ink placeholder:text-ink-mute focus-visible:outline-brand-500"
              />
          <fieldset disabled={busy || preparing} aria-label="Post tools" className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ImageIcon className="h-4 w-4 text-brand-700" aria-hidden="true" />
              Photos
            </button>
            <button
              type="button"
              onClick={handleVideoPickerClick}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <VideoIcon className="h-4 w-4 text-indigo-700" aria-hidden="true" />
              Videos
            </button>
            <button
              type="button"
              onClick={handleAiDraftClick}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-indigo-800 hover:bg-indigo-50"
            >
              <SparklesIcon className="h-4 w-4" aria-hidden="true" />
              AI draft
            </button>
          </fieldset>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => void handleMediaUpload(event, "image")}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            multiple
            className="hidden"
            onChange={(event) => void handleMediaUpload(event, "video")}
          />

          {media.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {media.map((item) => (
                <div key={item.id} className="overflow-hidden rounded-[1.4rem] border border-slate-200 bg-slate-50">
                  {item.type === "image" ? (
                    <img src={item.src} alt={item.alt} className="h-48 w-full object-cover" />
                  ) : (
                    <video src={item.src} controls className="h-48 w-full object-cover" />
                  )}
                  <div className="flex items-center justify-between gap-3 px-4 py-3">
                    <p className="min-w-0 truncate text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                      {item.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMedia((current) => current.filter((entry) => entry.id !== item.id))}
                      className="text-xs font-semibold text-rose-700 hover:text-rose-800"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {statusMessage ? (
            <p role="status" className="mt-4 text-sm text-brand-800">{statusMessage}</p>
          ) : null}
        </Card>
      {subscriptionPrompt ? (
        <SubscriptionPromptModal prompt={subscriptionPrompt} onClose={() => setSubscriptionPrompt(null)} />
      ) : null}
    </div>
  );
}
