"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Code2,
  Edit3,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";

interface EmailClientRow {
  id: string;
  clientId: string;
  name: string;
  fromName: string;
  fromPreview: string;
  description: string;
  replyTo: string | null;
  enabled: boolean;
  hourlyLimit: number;
  sentCount: number;
}

interface EmailLogRow {
  id: string;
  clientName: string;
  from: string;
  to: string[];
  subject: string;
  tag: string;
  ok: boolean;
  provider: string;
  error: string | null;
  createdAt: string;
}

export default function DevelopersEmailListPage() {
  const [clients, setClients] = useState<EmailClientRow[]>([]);
  const [logs, setLogs] = useState<EmailLogRow[]>([]);
  const [mailStatus, setMailStatus] = useState<{
    configured: boolean;
    provider: string;
    sampleFrom: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [testingClientId, setTestingClientId] = useState<string | null>(null);
  const [testToEmail, setTestToEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [busyClient, setBusyClient] = useState<string | null>(null);
  const [showDocs, setShowDocs] = useState(false);

  const [secretBanner, setSecretBanner] = useState<{
    title: string;
    client_id: string;
    client_secret: string;
  } | null>(null);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://sse-account.vercel.app";

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/email-clients", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setClients(j.clients || []);
        setLogs(j.logs || []);
        setMailStatus(j.mailStatus || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleEnabled(c: EmailClientRow) {
    setBusyClient(c.clientId);
    try {
      const res = await fetch("/api/admin/email-clients", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: c.clientId, enabled: !c.enabled }),
      });
      if (res.ok) {
        flash(`${c.name} ${c.enabled ? "disabled" : "enabled"}.`);
        await load();
      }
    } finally {
      setBusyClient(null);
    }
  }

  async function rotateSecret(c: EmailClientRow) {
    if (
      !confirm(
        `Rotate Client Secret for "${c.name}"? Apps still using the old secret will stop sending emails until updated.`
      )
    ) {
      return;
    }
    setBusyClient(c.clientId);
    try {
      const res = await fetch("/api/admin/email-clients", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: c.clientId, rotate_secret: true }),
      });
      const j = await res.json();
      if (res.ok && j.client_secret) {
        setSecretBanner({
          title: `New Client Secret for ${c.name}`,
          client_id: c.clientId,
          client_secret: j.client_secret,
        });
      }
    } finally {
      setBusyClient(null);
    }
  }

  async function deleteClient(c: EmailClientRow) {
    if (!confirm(`Delete Email API client "${c.name}"?`)) return;
    setBusyClient(c.clientId);
    try {
      const res = await fetch(
        `/api/admin/email-clients?clientId=${encodeURIComponent(c.clientId)}`,
        { method: "DELETE", credentials: "include" }
      );
      if (res.ok) {
        flash(`Deleted ${c.name}.`);
        await load();
      }
    } finally {
      setBusyClient(null);
    }
  }

  async function sendTestEmail(clientId: string) {
    if (!testToEmail.trim()) return;
    setSendingTest(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/email-clients", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          clientId,
          to: testToEmail.trim(),
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error + (j.hint ? ` — ${j.hint}` : ""));
        return;
      }
      flash(`Test email sent via ${j.provider} as "${j.from}"!`);
      setTestingClientId(null);
      await load();
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Mail className="h-5 w-5 text-emerald-400" />
            Central Email API (<code>/api/email</code>)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Per-app Client IDs &amp; Secrets that automatically brand the{" "}
            <code>From</code> display name for every first-party SSE app.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDocs((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-indigo-500"
          >
            <Code2 className="h-4 w-4 text-indigo-400" />
            API Docs
            <ChevronDown
              className={`h-3.5 w-3.5 transition ${showDocs ? "rotate-180" : ""}`}
            />
          </button>
          <Link
            href="/developers/emails/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            New Email Client
          </Link>
        </div>
      </div>

      {mailStatus && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
            mailStatus.configured
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {mailStatus.configured ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>
              {mailStatus.configured ? (
                <>
                  Transport active:{" "}
                  <strong className="uppercase">{mailStatus.provider}</strong> ·
                  Sample: <code>{mailStatus.sampleFrom}</code>
                </>
              ) : (
                "No email transport configured yet (add RESEND_API_KEY or SMTP credentials)."
              )}
            </span>
          </div>
          <span className="rounded-full bg-slate-950/60 px-2.5 py-0.5 font-mono text-[10px]">
            POST {origin}/api/email
          </span>
        </div>
      )}

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {secretBanner && (
        <div className="space-y-3 rounded-3xl border border-emerald-500/50 bg-emerald-950/30 p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              {secretBanner.title}
            </div>
            <button
              type="button"
              onClick={() => setSecretBanner(null)}
              className="rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5">
            <code className="truncate font-mono text-xs text-emerald-300">
              {secretBanner.client_secret}
            </code>
            <CopyButton value={secretBanner.client_secret} label="Copy" />
          </div>
        </div>
      )}

      {showDocs && (
        <pre className="overflow-x-auto rounded-3xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11px] leading-relaxed text-slate-200">
{`await fetch("${origin}/api/email", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-client-id": process.env.SSE_EMAIL_CLIENT_ID!,
    "x-client-secret": process.env.SSE_EMAIL_CLIENT_SECRET!,
  },
  body: JSON.stringify({
    to: "user@example.com",
    subject: "Security Alert",
    tag: "security-alert",
    template: {
      heading: "Action Required",
      message: "Your branded app notification body.",
      accentColor: "#f59e0b",
    },
  }),
});`}
        </pre>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-32 animate-pulse rounded-3xl bg-slate-900/70" />
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-10 text-center">
          <Mail className="mx-auto mb-3 h-10 w-10 text-slate-500" />
          <div className="text-base font-extrabold text-white">
            No Email API Clients Yet
          </div>
          <Link
            href="/developers/emails/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Create First Email Client
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {clients.map((c) => {
            const isTesting = testingClientId === c.clientId;
            return (
              <div
                key={c.clientId}
                className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-white">
                      {c.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        c.enabled
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {c.enabled ? "Active" : "Disabled"}
                    </span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                      {c.sentCount.toLocaleString()} sent · {c.hourlyLimit}/hr
                    </span>
                  </div>
                  <div className="break-all font-mono text-xs text-emerald-300">
                    From: {c.fromPreview}
                  </div>
                  {c.description && (
                    <p className="text-xs text-slate-400">{c.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                  <span className="text-[10px] font-bold uppercase text-slate-500">
                    Client ID:
                  </span>
                  <code className="break-all font-mono text-slate-200">
                    {c.clientId}
                  </code>
                  <CopyButton value={c.clientId} label="" />
                </div>

                {isTesting && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-950/20 p-3 sm:flex-row">
                    <input
                      type="email"
                      value={testToEmail}
                      onChange={(e) => setTestToEmail(e.target.value)}
                      placeholder="Enter recipient email for live test..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={sendingTest || !testToEmail.trim()}
                      onClick={() => void sendTestEmail(c.clientId)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      {sendingTest ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Send as {c.fromName}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTestingClientId(isTesting ? null : c.clientId);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Test
                  </button>
                  <button
                    type="button"
                    disabled={busyClient === c.clientId}
                    onClick={() => void toggleEnabled(c)}
                    className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500"
                  >
                    {c.enabled ? "Disable" : "Enable"}
                  </button>
                  <Link
                    href={`/developers/emails/${encodeURIComponent(c.clientId)}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyClient === c.clientId}
                    onClick={() => void rotateSecret(c)}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Rotate Secret
                  </button>
                  <button
                    type="button"
                    disabled={busyClient === c.clientId}
                    onClick={() => void deleteClient(c)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Deliveries Log */}
      <div className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-white">
              Recent /api/email Deliveries ({logs.length})
            </h3>
            <p className="text-[11px] text-slate-400">
              Auto-deleted after 7 days via MongoDB TTL index.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-slate-700 bg-slate-800/80 p-2 text-slate-300 hover:border-indigo-500 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">No API emails sent recently.</p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {logs.map((l) => (
              <div
                key={l.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        l.ok
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {l.ok ? "SENT" : "FAILED"}
                    </span>
                    <span className="font-bold text-white">{l.clientName}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                      {l.tag}
                    </span>
                  </div>
                  <div className="mt-1 truncate font-medium text-slate-200">
                    {l.subject}
                  </div>
                  <div className="truncate font-mono text-[10px] text-slate-400">
                    From: {l.from} → To: {l.to.join(", ")}
                  </div>
                  {l.error && (
                    <div className="mt-1 text-[11px] text-rose-400">
                      {l.error}
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-right font-mono text-[10px] text-slate-500">
                  <div className="uppercase">{l.provider}</div>
                  <div>{new Date(l.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
