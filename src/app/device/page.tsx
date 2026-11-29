"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  LogIn,
  QrCode,
  ShieldCheck,
  Smartphone,
  XCircle,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthContext";
import { SITE_SETTINGS } from "@/lib/site-settings";

function DeviceAuthInner() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const initialCode = (searchParams.get("user_code") || "").toUpperCase();
  const [userCode, setUserCode] = useState(initialCode);
  const [step, setStep] = useState<"input" | "confirm" | "approved" | "denied">(
    "input"
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCode) {
      setUserCode(initialCode);
    }
  }, [initialCode]);

  function normalizeCode(raw: string): string {
    return raw.trim().replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  }

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = normalizeCode(userCode);
    if (cleaned.length < 4) {
      setError("Enter the verification code shown on your device or bot.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const devFn = (authClient as any).device;
      if (!devFn) {
        throw new Error("Device authorization plugin is not initialized.");
      }
      const res = await devFn({ query: { user_code: cleaned } });
      if (res?.error) {
        setError(
          res.error.message ||
            "Invalid or expired device code. Request a new code on your device."
        );
        return;
      }
      setUserCode(cleaned);
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDecision(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const devFn = (authClient as any).device;
      const cleaned = normalizeCode(userCode);
      const res = approve
        ? await devFn.approve({ userCode: cleaned })
        : await devFn.deny({ userCode: cleaned });
      if (res?.error) {
        setError(res.error.message || "Could not complete authorization.");
        return;
      }
      setStep(approve ? "approved" : "denied");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authorization error.");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) {
    return (
      <div className="py-20 text-center text-xs text-slate-400">
        Checking session...
      </div>
    );
  }

  if (!user) {
    const nextUrl = initialCode
      ? `/device?user_code=${encodeURIComponent(initialCode)}`
      : "/device";
    return (
      <div className="mx-auto mt-10 max-w-md rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
          <QrCode className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-white">
          Sign In to Authorize Device
        </h1>
        <p className="mt-2 text-xs text-slate-400">
          Sign in to your {SITE_SETTINGS.siteName} profile first, then approve the
          code shown on your Android APK, Discord bot, or CLI.
        </p>
        <Link
          href={`/sign-in?next=${encodeURIComponent(nextUrl)}`}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
        >
          <LogIn className="h-4 w-4" />
          Sign In to Continue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-4 max-w-md sm:mt-10">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/75 p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <Smartphone className="h-7 w-7" />
          </div>
          <span className="rounded-full bg-indigo-500/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300">
            Device &amp; QR Authorization
          </span>
          <h1 className="mt-2 text-xl font-extrabold text-white">
            Connect a Device or Bot
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as <strong className="text-white">{user.name}</strong> (
            {user.email})
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {step === "input" && (
          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Enter the Code Shown on Your Device
              </label>
              <input
                required
                autoFocus
                value={userCode}
                onChange={(e) => setUserCode(e.target.value.toUpperCase())}
                placeholder="ABCD-1234"
                maxLength={16}
                className="w-full rounded-2xl border-2 border-slate-800 bg-slate-950 px-4 py-3.5 text-center font-mono text-xl font-extrabold tracking-[0.25em] text-white uppercase placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy || userCode.trim().length < 4}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Verify Code
            </button>
          </form>
        )}

        {step === "confirm" && (
          <div className="space-y-5 text-center">
            <div className="rounded-2xl border border-indigo-500/35 bg-indigo-500/10 p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                Confirm Device Code
              </div>
              <div className="mt-1 font-mono text-2xl font-black tracking-[0.22em] text-white">
                {userCode}
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                Only approve if you initiated this login on your SSE mobile APK,
                Discord bot, Telegram bot, or CLI.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDecision(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                <XCircle className="h-4 w-4 text-rose-400" />
                Deny
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDecision(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                Approve
              </button>
            </div>
          </div>
        )}

        {step === "approved" && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Device Approved!</h2>
            <p className="text-xs text-slate-400">
              You can close this tab and return to your app or bot — it will sign
              in automatically within a few seconds.
            </p>
            <Link
              href="/account"
              className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              Back to Account Center
            </Link>
          </div>
        )}

        {step === "denied" && (
          <div className="space-y-4 text-center">
            <XCircle className="mx-auto h-12 w-12 text-rose-400" />
            <h2 className="text-base font-bold text-white">Request Denied</h2>
            <p className="text-xs text-slate-400">
              The device code was rejected. No access was granted.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep("input");
                setUserCode("");
              }}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
            >
              Enter Another Code
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DeviceAuthorizationPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs text-slate-400">
          Loading device login...
        </div>
      }
    >
      <DeviceAuthInner />
    </Suspense>
  );
}
