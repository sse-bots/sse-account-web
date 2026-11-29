"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Code2,
  Key,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { PERSONAL_API_SCOPES } from "@/lib/account-features";

interface ApiKeyRow {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string | null;
  expired: boolean;
}

export default function AccountApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["profile:read", "gaming:read"]);
  const [expiresInDays, setExpiresInDays] = useState(90);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdKeyBanner, setCreatedKeyBanner] = useState<{
    name: string;
    rawKey: string;
  } | null>(null);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://sse-account.vercel.app";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/api-keys", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setKeys(j.keys || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function toggleScope(id: string) {
    setScopes((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((s) => s !== id)
          : prev
        : [...prev, id]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/account/api-keys", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), scopes, expiresInDays }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not create API key.");
        return;
      }
      setCreatedKeyBanner({ name: name.trim(), rawKey: j.rawKey });
      setName("");
      setShowCreate(false);
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(row: ApiKeyRow) {
    if (!confirm(`Permanently revoke API key "${row.name}"?`)) return;
    await fetch(`/api/account/api-keys?id=${encodeURIComponent(row.id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">
              Personal API Keys ({keys.length}/15)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Generate scoped, expiring Bearer tokens (<code>sse_pat_...</code>) for
            your Discord bots, Telegram bots, or automation scripts without exposing
            session cookies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 sm:self-center"
        >
          {showCreate ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showCreate ? "Close" : "Generate New Key"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {createdKeyBanner && (
        <div className="space-y-3 rounded-3xl border border-emerald-500/50 bg-emerald-500/10 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Key Created: {createdKeyBanner.name}
              </div>
              <p className="mt-0.5 text-xs text-emerald-200/80">
                Copy this key right now — for security it is SHA-256 hashed in
                MongoDB and will never be shown again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatedKeyBanner(null)}
              className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-500/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-slate-950/80 px-3.5 py-2.5">
            <code className="truncate font-mono text-xs text-emerald-300">
              {createdKeyBanner.rawKey}
            </code>
            <CopyButton value={createdKeyBanner.rawKey} label="Copy Key" />
          </div>
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-3xl border border-indigo-500/40 bg-slate-900/70 p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Key Label *
              </label>
              <input
                required
                minLength={2}
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tournament Sync Bot"
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Expiration
              </label>
              <select
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-white"
              >
                <option value={30}>30 Days</option>
                <option value={90}>90 Days (Recommended)</option>
                <option value={365}>1 Year</option>
                <option value={0}>Never Expires</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">
              Allowed Scopes
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PERSONAL_API_SCOPES.map((sc) => {
                const active = scopes.includes(sc.id);
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => toggleScope(sc.id)}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-500 bg-indigo-500/15"
                        : "border-slate-800 bg-slate-950/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{sc.label}</div>
                      <div className="font-mono text-[10px] text-indigo-300">
                        {sc.id}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {sc.description}
                      </div>
                    </div>
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        active
                          ? "border-indigo-500 bg-indigo-600 text-white"
                          : "border-slate-700"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Create Scoped API Key
          </button>
        </form>
      )}

      {/* Existing Keys */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-5">
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Loading personal API keys...
          </div>
        ) : keys.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No personal API keys yet. Click <strong>Generate New Key</strong> above
            to create one.
          </div>
        ) : (
          <div className="space-y-3">
            {keys.map((k) => (
              <div
                key={k.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{k.name}</span>
                    <code className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-indigo-300">
                      {k.keyPrefix}••••••••
                    </code>
                    {k.expired && (
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                        Expired
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {k.scopes.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {k.expiresAt
                      ? `Expires ${new Date(k.expiresAt).toLocaleDateString()}`
                      : "No expiry"}{" "}
                    ·{" "}
                    {k.lastUsedAt
                      ? `Last used ${new Date(k.lastUsedAt).toLocaleString()}`
                      : "Never used"}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleRevoke(k)}
                  className="inline-flex items-center gap-1.5 self-start rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 sm:self-center"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verification Endpoint Snippet */}
      <div className="space-y-2 rounded-3xl border border-slate-800 bg-slate-950/60 p-5 text-xs">
        <div className="flex items-center gap-2 font-bold text-white">
          <Code2 className="h-4 w-4 text-indigo-400" />
          Using Your Key from Bots &amp; Scripts
        </div>
        <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/80 p-3 font-mono text-[11px] text-slate-300">
{`curl -H "Authorization: Bearer sse_pat_YOUR_KEY" \
  ${origin}/api/account/api-keys/verify`}
        </pre>
      </div>
    </div>
  );
}
