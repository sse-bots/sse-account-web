"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Code2,
  Edit3,
  KeyRound,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Save,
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
  lastUsedAt: string | null;
  createdAt: string | null;
}

interface EmailLogRow {
  id: string;
  clientId: string;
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

const APP_PRESETS = [
  {
    name: "SSE Vault",
    fromName: "SSE Vault",
    description: "PIN reset links, wrong-PIN lockout alerts, and vault security notices.",
  },
  {
    name: "SSE Tournament",
    fromName: "SSE Tournament",
    description: "Match schedules, bracket updates, and tournament announcements.",
  },
  {
    name: "SSE Nexus",
    fromName: "SSE Nexus",
    description: "Bot activation approvals, server alerts, and key notifications.",
  },
];

export default function DevelopersEmailApiPage() {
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

  // Create Form
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [fromName, setFromName] = useState("");
  const [description, setDescription] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [hourlyLimit, setHourlyLimit] = useState(200);
  const [creating, setCreating] = useState(false);

  // Edit Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editFromName, setEditFromName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editReplyTo, setEditReplyTo] = useState("");
  const [editHourlyLimit, setEditHourlyLimit] = useState(200);
  const [savingEdit, setSavingEdit] = useState(false);

  // Test Send state
  const [testingClientId, setTestingClientId] = useState<string | null>(null);
  const [testToEmail, setTestToEmail] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  // One-Time Secret Reveal Banner
  const [secretBanner, setSecretBanner] = useState<{
    title: string;
    fromName: string;
    client_id: string;
    client_secret: string;
  } | null>(null);

  const [busyClient, setBusyClient] = useState<string | null>(null);
  const [showDocs, setShowDocs] = useState(false);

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
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error || "Could not load email clients.");
      }
    } catch {
      setError("Network error while loading Email API clients.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/email-clients", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: name.trim(),
          fromName: (fromName.trim() || name.trim()),
          description: description.trim(),
          replyTo: replyTo.trim(),
          hourlyLimit: Number(hourlyLimit) || 200,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not create email client.");
        return;
      }
      setSecretBanner({
        title: `Email API Client Created: ${j.client?.name || name}`,
        fromName: j.client?.fromName || fromName || name,
        client_id: j.credentials.client_id,
        client_secret: j.credentials.client_secret,
      });
      setName("");
      setFromName("");
      setDescription("");
      setReplyTo("");
      setHourlyLimit(200);
      setShowCreate(false);
      await load();
    } finally {
      setCreating(false);
    }
  }

  function startEdit(c: EmailClientRow) {
    setEditingId(c.clientId);
    setEditName(c.name);
    setEditFromName(c.fromName);
    setEditDescription(c.description);
    setEditReplyTo(c.replyTo || "");
    setEditHourlyLimit(c.hourlyLimit);
    setError(null);
  }

  async function saveEdit(clientId: string) {
    setSavingEdit(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/email-clients", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          name: editName.trim(),
          fromName: editFromName.trim(),
          description: editDescription.trim(),
          replyTo: editReplyTo.trim(),
          hourlyLimit: Number(editHourlyLimit) || 200,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not update email client.");
        return;
      }
      setEditingId(null);
      flash("Email client updated.");
      await load();
    } finally {
      setSavingEdit(false);
    }
  }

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
        `Rotate Client Secret for "${c.name}"? Any app still using the old secret will stop sending emails until updated.`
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
          fromName: c.fromName,
          client_id: c.clientId,
          client_secret: j.client_secret,
        });
        await load();
      } else {
        setError(j.error || "Could not rotate secret.");
      }
    } finally {
      setBusyClient(null);
    }
  }

  async function deleteClient(c: EmailClientRow) {
    if (!confirm(`Delete Email API client "${c.name}" (${c.clientId})?`)) {
      return;
    }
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
      {/* Header + Create Button */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Mail className="h-5 w-5 text-emerald-400" />
            Central Email API (<code>/api/email</code>)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Create per-app Client IDs &amp; Secrets. Every request automatically
            sets the <code>From</code> display name to the app&apos;s registered
            sender name (e.g. <code>SSE Vault</code>, <code>SSE Tournament</code>).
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

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            New Email Client
          </button>
        </div>
      </div>

      {/* Mail Provider Status Banner */}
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
                  Example sender: <code>{mailStatus.sampleFrom}</code>
                </>
              ) : (
                "No email provider configured yet. Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS in Vercel."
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

      {/* One-Time Generated Credentials Banner */}
      {secretBanner && (
        <div className="space-y-3 rounded-3xl border border-emerald-500/50 bg-emerald-950/30 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                {secretBanner.title}
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                Copy your <strong>Client Secret</strong> now — it is hashed with
                scrypt and will never be shown again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSecretBanner(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2.5">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Client ID
                </div>
                <div className="truncate font-mono text-xs text-white">
                  {secretBanner.client_id}
                </div>
              </div>
              <CopyButton value={secretBanner.client_id} label="Copy" />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2.5">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Client Secret (Shown Once)
                </div>
                <div className="truncate font-mono text-xs text-emerald-300">
                  {secretBanner.client_secret}
                </div>
              </div>
              <CopyButton value={secretBanner.client_secret} label="Copy" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ready-to-paste .env for {secretBanner.fromName}
              </span>
              <CopyButton
                value={`SSE_EMAIL_API_URL=${origin}/api/email\nSSE_EMAIL_CLIENT_ID=${secretBanner.client_id}\nSSE_EMAIL_CLIENT_SECRET=${secretBanner.client_secret}`}
                label="Copy .env"
              />
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] text-slate-300">
{`SSE_EMAIL_API_URL=${origin}/api/email
SSE_EMAIL_CLIENT_ID=${secretBanner.client_id}
SSE_EMAIL_CLIENT_SECRET=${secretBanner.client_secret}`}
            </pre>
          </div>
        </div>
      )}

      {/* Collapsible API Integration Guide */}
      {showDocs && (
        <div className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-5 text-xs">
          <div className="font-extrabold text-white">
            How to Send Emails from SSE Vault, SSE Tournament &amp; Other Apps
          </div>
          <p className="text-slate-400">
            Send a <code>POST</code> request to <code>{origin}/api/email</code>{" "}
            with headers <code>x-client-id</code> and{" "}
            <code>x-client-secret</code> (or HTTP <code>Authorization: Basic</code>).
            The <code>From</code> header is automatically set to the client&apos;s
            registered Sender Name (for example, <code>SSE Vault &lt;...&gt;</code>).
          </p>
          <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
{`await fetch("${origin}/api/email", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-client-id": process.env.SSE_EMAIL_CLIENT_ID!,
    "x-client-secret": process.env.SSE_EMAIL_CLIENT_SECRET!,
  },
  body: JSON.stringify({
    to: "user@example.com",
    subject: "Security Alert: Multiple Wrong PIN Attempts",
    tag: "security-alert",
    // Pass custom html/text OR use the built-in branded template:
    template: {
      heading: "5 Failed Vault PIN Attempts Detected",
      message: "Your SSE Vault was temporarily locked for 2 minutes after 5 incorrect PIN entries.",
      actionLabel: "Open SSE Vault Security",
      actionUrl: "https://sse-vault-amber.vercel.app/vault/settings",
      accentColor: "#f59e0b",
    },
  }),
});`}
          </pre>
        </div>
      )}

      {/* Create New Email Client Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-3xl border border-indigo-500/40 bg-slate-900/80 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white">
              Register First-Party Email Client
            </h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Quick SSE App Presets */}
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                App Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!fromName || fromName === name) setFromName(e.target.value);
                }}
                placeholder="e.g. SSE Vault"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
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
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Default Reply-To Email (optional)
              </label>
              <input
                type="email"
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
                placeholder="support@yourdomain.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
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
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {creating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <KeyRound className="h-3.5 w-3.5" />
              )}
              Generate Client ID &amp; Secret
            </button>
          </div>
        </form>
      )}

      {/* Registered Email Clients List */}
      {loading ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-3xl bg-slate-900/70" />
          <div className="h-28 animate-pulse rounded-3xl bg-slate-900/70" />
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-10 text-center">
          <Mail className="mx-auto mb-3 h-10 w-10 text-slate-500" />
          <div className="text-base font-extrabold text-white">
            No Email API Clients Yet
          </div>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            Create an Email API client for SSE Vault, SSE Tournament, or SSE
            Nexus to get a Client ID &amp; Secret that replaces the sender{" "}
            <code>From</code> name automatically.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Create First Email Client
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {clients.map((c) => {
            const isEditing = editingId === c.clientId;
            const isTesting = testingClientId === c.clientId;
            return (
              <div
                key={c.clientId}
                className="space-y-3.5 rounded-3xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 space-y-1">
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
                    <div className="font-mono text-xs text-emerald-300">
                      From: {c.fromPreview}
                    </div>
                    {c.description && (
                      <p className="text-xs text-slate-400">{c.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyClient === c.clientId}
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
                      onClick={() => toggleEnabled(c)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500"
                    >
                      {c.enabled ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingId(null) : startEdit(c)
                      }
                      title="Edit client"
                      className="rounded-xl border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:border-indigo-500 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyClient === c.clientId}
                      onClick={() => rotateSecret(c)}
                      title="Rotate client secret"
                      className="rounded-xl border border-slate-700 bg-slate-800/80 p-1.5 text-amber-300 hover:border-amber-500"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyClient === c.clientId}
                      onClick={() => deleteClient(c)}
                      title="Delete client"
                      className="rounded-xl border border-slate-700 bg-slate-800/80 p-1.5 text-rose-400 hover:border-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Client ID Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      Client ID:{" "}
                    </span>
                    <span className="break-all font-mono text-slate-200">
                      {c.clientId}
                    </span>
                  </div>
                  <CopyButton value={c.clientId} label="Copy ID" />
                </div>

                {/* Inline Test Send Box */}
                {isTesting && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-950/20 p-3 sm:flex-row">
                    <input
                      type="email"
                      value={testToEmail}
                      onChange={(e) => setTestToEmail(e.target.value)}
                      placeholder="Enter recipient email for live test..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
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

                {/* Inline Edit Form */}
                {isEditing && (
                  <div className="space-y-3 rounded-2xl border border-indigo-500/35 bg-slate-950/70 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          App Name
                        </label>
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Sender &ldquo;From&rdquo; Display Name
                        </label>
                        <input
                          value={editFromName}
                          onChange={(e) => setEditFromName(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Reply-To Email
                        </label>
                        <input
                          value={editReplyTo}
                          onChange={(e) => setEditReplyTo(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Hourly Limit
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={5000}
                          value={editHourlyLimit}
                          onChange={(e) =>
                            setEditHourlyLimit(Number(e.target.value))
                          }
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                        Description
                      </label>
                      <input
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-xl border border-slate-700 px-3.5 py-1.5 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => void saveEdit(c.clientId)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                      >
                        {savingEdit ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Recent API Email Delivery Logs (Auto-Purged after 7 Days) */}
      <div className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-white">
              Recent /api/email Deliveries ({logs.length})
            </h3>
            <p className="text-[11px] text-slate-400">
              Delivery logs are automatically deleted after 7 days to keep
              MongoDB clean.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-slate-700 bg-slate-800/80 p-2 text-slate-300 hover:border-indigo-500 hover:text-white"
            title="Refresh logs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">
            No API emails sent in the last 7 days.
          </p>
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
