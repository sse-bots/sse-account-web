"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";

interface EmailClientRow {
  clientId: string;
  name: string;
  fromName: string;
  description: string;
  replyTo: string | null;
  hourlyLimit: number;
}

const APP_PRESETS = [
  {
    name: "SSE Vault",
    fromName: "SSE Vault",
    description:
      "PIN reset links, wrong-PIN lockout alerts, and vault security notices.",
  },
  {
    name: "SSE Tournament",
    fromName: "SSE Tournament",
    description:
      "Match schedules, bracket updates, and tournament announcements.",
  },
  {
    name: "SSE RoleLogic",
    fromName: "SSE RoleLogic",
    description: "Server role automation notices and hierarchy alerts.",
  },
  {
    name: "SSE Nexus",
    fromName: "SSE Nexus",
    description: "Bot activation approvals, server alerts, and key updates.",
  },
];

export function EmailClientForm({ editClientId }: { editClientId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(editClientId);

  const [loading, setLoading] = useState(isEdit);
  const [notFound, setNotFound] = useState(false);

  const [name, setName] = useState("");
  const [fromName, setFromName] = useState("");
  const [description, setDescription] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [hourlyLimit, setHourlyLimit] = useState(200);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCreds, setCreatedCreds] = useState<{
    fromName: string;
    client_id: string;
    client_secret: string;
  } | null>(null);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://sse-account.vercel.app";

  useEffect(() => {
    if (!editClientId) return;
    setLoading(true);
    fetch("/api/admin/email-clients", {
      cache: "no-store",
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = (d?.clients || []) as EmailClientRow[];
        const found = list.find((c) => c.clientId === editClientId);
        if (!found) {
          setNotFound(true);
          return;
        }
        setName(found.name);
        setFromName(found.fromName);
        setDescription(found.description || "");
        setReplyTo(found.replyTo || "");
        setHourlyLimit(found.hourlyLimit || 200);
      })
      .catch(() => setError("Could not load email client details."))
      .finally(() => setLoading(false));
  }, [editClientId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/email-clients", {
        method: isEdit ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                clientId: editClientId,
                name: name.trim(),
                fromName: (fromName.trim() || name.trim()),
                description: description.trim(),
                replyTo: replyTo.trim(),
                hourlyLimit: Number(hourlyLimit) || 200,
              }
            : {
                action: "create",
                name: name.trim(),
                fromName: (fromName.trim() || name.trim()),
                description: description.trim(),
                replyTo: replyTo.trim(),
                hourlyLimit: Number(hourlyLimit) || 200,
              }
        ),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not save email client.");
        return;
      }
      if (isEdit) {
        router.push("/developers/emails");
        router.refresh();
      } else {
        setCreatedCreds({
          fromName: j.client?.fromName || fromName || name,
          client_id: j.credentials.client_id,
          client_secret: j.credentials.client_secret,
        });
      }
    } catch {
      setError("Network error while saving email client.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-800/70" />
        <div className="h-80 animate-pulse rounded-3xl bg-slate-900/70" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-amber-400" />
        <h2 className="text-lg font-extrabold text-white">
          Email Client Not Found
        </h2>
        <Link
          href="/developers/emails"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Email API
        </Link>
      </div>
    );
  }

  if (createdCreds) {
    const envBlock = `SSE_EMAIL_API_URL=${origin}/api/email\nSSE_EMAIL_CLIENT_ID=${createdCreds.client_id}\nSSE_EMAIL_CLIENT_SECRET=${createdCreds.client_secret}`;
    return (
      <div className="mx-auto max-w-2xl space-y-5 rounded-3xl border border-emerald-500/45 bg-emerald-950/25 p-6">
        <div className="flex items-center gap-2.5 text-emerald-300">
          <ShieldCheck className="h-6 w-6" />
          <div>
            <h2 className="text-lg font-extrabold">
              Email Client Ready: {createdCreds.fromName}
            </h2>
            <p className="text-xs text-slate-300">
              Copy your Client Secret now — it is scrypt-hashed and will never
              be shown again.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Client ID
              </div>
              <div className="truncate font-mono text-xs text-white">
                {createdCreds.client_id}
              </div>
            </div>
            <CopyButton value={createdCreds.client_id} label="Copy" />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Client Secret (Shown Once)
              </div>
              <div className="truncate font-mono text-xs text-emerald-300">
                {createdCreds.client_secret}
              </div>
            </div>
            <CopyButton value={createdCreds.client_secret} label="Copy" />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                Ready-to-paste .env
              </span>
              <CopyButton value={envBlock} label="Copy .env" />
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] text-slate-300">
              {envBlock}
            </pre>
          </div>
        </div>

        <div className="flex justify-end">
          <Link
            href="/developers/emails"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Done · Back to Email API
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/developers/emails"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Email API
        </Link>
        <h2 className="mt-1 text-xl font-extrabold text-white">
          {isEdit
            ? `Edit Email Client · ${name || editClientId}`
            : "Create First-Party Email Client"}
        </h2>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6"
      >
        {!isEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400">
              Quick Presets:
            </span>
            {APP_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setName(p.name);
                  setFromName(p.fromName);
                  setDescription(p.description);
                }}
                className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-[11px] font-semibold text-indigo-300 hover:border-indigo-500"
              >
                + {p.name}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              App Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!isEdit && (!fromName || fromName === name)) {
                  setFromName(e.target.value);
                }
              }}
              placeholder="e.g. SSE Vault"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Sender &ldquo;From&rdquo; Display Name *
            </label>
            <input
              required
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="e.g. SSE Vault"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Default Reply-To Email (optional)
            </label>
            <input
              type="email"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              placeholder="support@yourdomain.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Hourly Rate Limit
            </label>
            <input
              type="number"
              min={10}
              max={5000}
              value={hourlyLimit}
              onChange={(e) => setHourlyLimit(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Description (optional)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What emails does this app send?"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <Link
            href="/developers/emails"
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isEdit ? (
              <Save className="h-4 w-4" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            {isEdit ? "Save Changes" : "Generate Client ID & Secret"}
          </button>
        </div>
      </form>
    </div>
  );
}
