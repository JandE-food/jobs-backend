"use client";

import { useState, type FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { apiUrl, readJsonResponse, type SessionUser } from "../../api";
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  LockKeyholeIcon,
  MailIcon,
  UserRoundIcon,
} from "../icons";

import { AuthLayout } from "../AuthLayout";
import { useKindredAuth } from "../app/kindred-provider";
import { Button, Card, IconButton } from "../primitives";
import { TransitionLink, navigateWithTransition } from "../TransitionLink";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseDateInput(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function isAtLeast18(dateOfBirth: string) {
  const parsed = parseDateInput(dateOfBirth);

  if (!parsed) {
    return false;
  }

  const now = new Date();
  let age = now.getUTCFullYear() - parsed.year;
  const monthDelta = now.getUTCMonth() + 1 - parsed.month;
  const dayDelta = now.getUTCDate() - parsed.day;

  if (monthDelta < 0 || (monthDelta === 0 && dayDelta < 0)) {
    age -= 1;
  }

  return age >= 18;
}

function getAdultDateLimit() {
  const now = new Date();
  const adultDate = new Date(
    Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate()),
  );

  return adultDate.toISOString().slice(0, 10);
}

export function SignupPage() {
  const router = useRouter();
  const { signIn } = useKindredAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    dateOfBirth: "",
    password: "",
    confirmPassword: "",
    agreed: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || !emailPattern.test(form.email)) {
      setError("Add your name and a valid email address to continue.");
      return;
    }

    if (!form.dateOfBirth) {
      setError("Add your date of birth to continue.");
      return;
    }

    if (!isAtLeast18(form.dateOfBirth)) {
      setError("You must be at least 18 years old to sign up.");
      return;
    }

    if (form.password.length < 8) {
      setError("Add your name, a valid email, and a password with at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Your password confirmation does not match.");
      return;
    }

    if (!form.agreed) {
      setError("Please accept the Terms and Privacy Notice to continue.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const response = await fetch(`${apiUrl}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: form.name.trim(),
          email: form.email.trim(),
          dateOfBirth: form.dateOfBirth,
          password: form.password,
        }),
      });
      const payload = await readJsonResponse<{
        token?: string;
        user?: SessionUser;
        ok?: boolean;
        message?: string;
      }>(response);

      if (!response.ok || !payload.user || !payload.token) {
        throw new Error(payload.message ?? "Unable to create account.");
      }

      signIn({
        token: payload.token,
        user: payload.user,
      });
      navigateWithTransition(router, "/");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to create account.",
      );
      setBusy(false);
      return;
    }

    setBusy(false);
  }

  return (
    <AuthLayout>
      <Card className="w-full max-w-xl p-5 shadow-[0_18px_45px_rgba(15,23,42,0.06)] sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-indigo-700">
          Launch your BEJELI profile
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950">
          Create a profile that gets noticed
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Set up your profile once, land directly in your account, and start onboarding with real discovery and posting tools.
        </p>

        <ul className="mt-5 space-y-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <li className="flex gap-2">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            A cleaner, curated discovery experience
          </li>
          <li className="flex gap-2">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            Social-style profile matching powered by BEJELI signals
          </li>
          <li className="flex gap-2">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            A clean first-run path into your profile, resume, and feed
          </li>
        </ul>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800"
            >
              {error}
            </p>
          ) : null}

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-slate-700">
            <p className="font-bold text-slate-900">Your account opens directly into onboarding.</p>
            <p className="mt-1 leading-relaxed text-slate-600">
              Complete your profile, upload your CV, and start building a real feed from your first session.
            </p>
          </div>

          <div>
            <label htmlFor="signup-name" className="mb-1.5 block text-sm font-bold text-slate-800">
              Full name
            </label>
            <div className="relative">
              <UserRoundIcon
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                placeholder="Your name"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-sm font-bold text-slate-800"
            >
              Email address
            </label>
            <div className="relative">
              <MailIcon
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <>
            <div>
              <label htmlFor="signup-dob" className="mb-1.5 block text-sm font-bold text-slate-800">
                DOB
              </label>
              <input
                id="signup-dob"
                type="date"
                value={form.dateOfBirth}
                onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })}
                max={getAdultDateLimit()}
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                required
              />
              <p className="mt-1.5 text-xs text-slate-600">
                You must be at least 18 years old to create an account.
              </p>
            </div>
            <div>
              <label
                htmlFor="signup-password"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Create password
              </label>
              <div className="relative">
                <LockKeyholeIcon
                  className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  aria-describedby="password-help"
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-12 text-base text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  required
                />
                <IconButton
                  label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-0 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? (
                    <EyeOffIcon className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <EyeIcon className="h-5 w-5" aria-hidden="true" />
                  )}
                </IconButton>
              </div>
              <p id="password-help" className="mt-1.5 text-xs text-slate-600">
                At least 8 characters.
              </p>
            </div>
            <div>
              <label
                htmlFor="signup-password-confirm"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Confirm password
              </label>
              <div className="relative">
                <LockKeyholeIcon
                  className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  id="signup-password-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-12 text-base text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  required
                />
              </div>
            </div>
          </>

          <div className="flex min-h-11 items-start gap-3 rounded-xl p-1 text-sm leading-relaxed text-slate-700 focus-within:ring-2 focus-within:ring-indigo-600">
            <input
              id="signup-agreement"
              type="checkbox"
              checked={form.agreed}
              onChange={(event) => setForm({ ...form, agreed: event.target.checked })}
              className="mt-0.5 h-5 w-5 rounded border-slate-400 text-indigo-700 focus:ring-indigo-600"
            />
            <label htmlFor="signup-agreement">
              I agree to the{" "}
              <Link href="/terms" className="font-bold text-indigo-800 underline underline-offset-2">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/settings/privacy" className="font-bold text-indigo-800 underline underline-offset-2">
                Privacy Notice
              </Link>
              .
            </label>
          </div>

          <Button type="submit" className="w-full">
            {busy ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already building on BEJELI?{" "}
          <TransitionLink
            href="/login"
            className="font-bold text-indigo-800 underline decoration-indigo-300 underline-offset-4 hover:text-indigo-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            Sign back in
          </TransitionLink>
        </p>
      </Card>
    </AuthLayout>
  );
}
