"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Globe,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { ScopeIcon } from "@/components/ScopeIcon";
import {
  SCOPE_CATEGORY_META,
  type OAuthScopeDefinition,
  type ScopeCategory,
} from "@/lib/scope-constants";

export default function ScopeStudioListPage() {
  const [scopes, setScopes] = useState<OAuthScopeDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ScopeCategory>("all");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/scopes", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setScopes(j.scopes || []);
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error || "Could not load OAuth scopes.");
      }
    } catch {
      setError("Network error while loading Scope Studio.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleEnabled(sc: OAuthScopeDefinition) {
    if (sc.slug === "openid") return;
    setBusySlug(sc.slug);
    setError(null);
    try {
      const res = await fetch("/api/admin/scopes", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: sc.slug, enabled: !sc.enabled }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not toggle scope.");
        return;
      }
      flash(`Scope "${sc.slug}" ${sc.enabled ? "disabled" : "enabled"}.`);
      await load();
    } finally {
      setBusySlug(null);
    }
  }

  async function deleteScope(sc: OAuthScopeDefinition) {
    if (sc.isSystem) return;
    if (
      !confirm(
        `Delete custom scope "${sc.slug}"? Apps requesting this scope will no longer be able to use it.`
      )
    ) {
      return;
    }
    setBusySlug(sc.slug);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/scopes?slug=${encodeURIComponent(sc.slug)}`,
        { method: "DELETE", credentials: "include" }
      );
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not delete scope.");
        return;
      }
      flash(`Deleted scope "${sc.slug}".`);
      await load();
    } finally {
      setBusySlug(null);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopes.filter((sc) => {
      if (catFilter !== "all" && sc.category !== catFilter) return false;
      if (!q) return true;
      return (
        sc.slug.toLowerCase().includes(q) ||
        sc.title.toLowerCase().includes(q) ||
        sc.description.toLowerCase().includes(q) ||
        sc.claims.some((c) => c.toLowerCase().includes(q)) ||
        sc.endpoints.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [scopes, query, catFilter]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <SlidersHorizontal className="h-5 w-5 text-emerald-400" />
            Scope Studio ({scopes.length})
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Define OAuth 2.1 / OIDC scopes synced live to discovery, OAuth Apps,
            Consent screens, and Scopes Reference.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/scopes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-500"
          >
            <BookOpen className="h-4 w-4 text-emerald-400" />
            Public Docs
          </Link>
          <Link
            href="/studio/scopes/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            New Scope
          </Link>
        </div>
      </div>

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

      {/* Search & Category Filter */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCatFilter("all")}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              catFilter === "all"
                ? "bg-indigo-600 text-white"
                : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
            }`}
          >
            All ({scopes.length})
          </button>
          {(Object.keys(SCOPE_CATEGORY_META) as ScopeCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                catFilter === cat
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              {SCOPE_CATEGORY_META[cat].label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scope, claim or API..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white"
          />
        </div>
      </div>

      {/* Responsive Clean Cards (No Truncated Headers, No Overlapping Buttons!) */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-3xl bg-slate-900/70"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((sc) => (
            <div
              key={sc.slug}
              className={`flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5 ${
                sc.enabled ? "" : "opacity-70"
              }`}
            >
              <div className="space-y-3">
                {/* Full-width Header (Zero cramped buttons fighting with title!) */}
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${sc.color}22`, color: sc.color }}
                  >
                    <ScopeIcon icon={sc.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-extrabold leading-snug text-white">
                        {sc.title}
                      </h3>
                      {sc.isSystem && (
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-300">
                          System
                        </span>
                      )}
                      {sc.sensitivity === "sensitive" && (
                        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                          Sensitive
                        </span>
                      )}
                      {!sc.enabled && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-rose-300">
                          Disabled
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <code className="break-all rounded-lg bg-slate-950 px-2 py-1 font-mono text-[11px] text-indigo-300">
                        {sc.slug}
                      </code>
                      <CopyButton value={sc.slug} label="" />
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {sc.description}
                </p>

                {sc.claims.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      Claims:
                    </span>
                    {sc.claims.map((cl) => (
                      <span
                        key={cl}
                        className="rounded-md bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-emerald-300"
                      >
                        {cl}
                      </span>
                    ))}
                  </div>
                )}

                {sc.endpoints.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      APIs:
                    </span>
                    {sc.endpoints.slice(0, 3).map((ep) => (
                      <span
                        key={ep}
                        className="max-w-full truncate rounded-md bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-cyan-300"
                      >
                        {ep}
                      </span>
                    ))}
                    {sc.endpoints.length > 3 && (
                      <span className="text-[10px] text-slate-500">
                        +{sc.endpoints.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Clean Footer Meta + Action Bar */}
              <div className="space-y-3 border-t border-slate-800/80 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-indigo-400" />
                    Used by <strong className="text-white">{sc.usedByCount || 0}</strong>{" "}
                    OAuth app(s)
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: `${SCOPE_CATEGORY_META[sc.category].color}1f`,
                      color: SCOPE_CATEGORY_META[sc.category].color,
                    }}
                  >
                    {SCOPE_CATEGORY_META[sc.category].label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {sc.slug !== "openid" && (
                    <button
                      type="button"
                      disabled={busySlug === sc.slug}
                      onClick={() => void toggleEnabled(sc)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500"
                    >
                      {sc.enabled ? "Disable" : "Enable"}
                    </button>
                  )}
                  <Link
                    href={`/studio/scopes/${encodeURIComponent(sc.slug)}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  {!sc.isSystem && (
                    <button
                      type="button"
                      disabled={busySlug === sc.slug}
                      onClick={() => void deleteScope(sc)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
