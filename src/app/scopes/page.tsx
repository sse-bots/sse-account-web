"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Code2,
  ExternalLink,
  Globe,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { CopyButton } from "@/components/CopyButton";
import { ScopeIcon } from "@/components/ScopeIcon";
import { SITE_SETTINGS } from "@/lib/site-settings";
import {
  SCOPE_CATEGORY_META,
  type OAuthScopeDefinition,
  type ScopeCategory,
} from "@/lib/scope-constants";

export default function ScopesReferencePage() {
  const { user } = useAuth();
  const [scopes, setScopes] = useState<OAuthScopeDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ScopeCategory>("all");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([
    "openid",
    "profile",
    "email",
  ]);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://sse-account.vercel.app";

  const perms = user?.permissions || [];
  const canManageScopes = Boolean(
    user?.isAdmin ||
      perms.includes("*") ||
      perms.includes("scopes:manage") ||
      perms.includes("oauth:manage")
  );

  useEffect(() => {
    fetch("/api/scopes", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.scopes)) setScopes(d.scopes);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function toggleSelected(slug: string) {
    if (slug === "openid") return;
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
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
        sc.usageExample.toLowerCase().includes(q) ||
        sc.claims.some((c) => c.toLowerCase().includes(q)) ||
        sc.endpoints.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [scopes, query, catFilter]);

  const scopeString = selectedSlugs.join(" ");
  const authorizeSnippet = `${origin}/api/auth/oauth2/authorize?response_type=code&client_id=YOUR_CLIENT_ID&redirect_uri=https://your-app.vercel.app/api/auth/callback/sse&scope=${encodeURIComponent(
    scopeString
  )}&state=RANDOM_STATE&code_challenge=PKCE_CHALLENGE&code_challenge_method=S256`;

  return (
    <div className="space-y-6">
      {/* Page Hero */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-[#0d1426] to-indigo-950/50 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <BookOpen className="h-3 w-3" />
            {SITE_SETTINGS.siteName} · OAuth 2.1 / OIDC Reference
          </div>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Scopes Directory &amp; Usage Guide
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Every active OAuth scope supported by {SITE_SETTINGS.siteName},
            including what each permission grants, which OIDC claims or APIs it
            unlocks, and which official SSE apps use it.
          </p>
        </div>

        {canManageScopes && (
          <Link
            href="/studio/scopes"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 sm:self-center"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Open Scope Studio
          </Link>
        )}
      </div>

      {/* Interactive Scope Snippet Builder */}
      <div className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-white">
            <Code2 className="h-4 w-4 text-indigo-400" />
            Interactive Scope String Builder
          </div>
          <div className="flex items-center gap-2">
            <CopyButton value={scopeString} label="Copy scope string" />
            <CopyButton value={authorizeSnippet} label="Copy Authorize URL" />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {scopes.map((sc) => {
            const active = selectedSlugs.includes(sc.slug);
            return (
              <button
                key={sc.slug}
                type="button"
                onClick={() => toggleSelected(sc.slug)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-xs transition ${
                  active
                    ? "border-indigo-500 bg-indigo-600/20 text-indigo-200"
                    : "border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                }`}
              >
                {active && <Check className="h-3 w-3 text-emerald-400" />}
                {sc.slug}
              </button>
            );
          })}
        </div>

        <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950 p-3.5 font-mono text-[11px] text-slate-300">
{`// Request these scopes in your SSE OAuth 2.1 authorize URL:
authUrl.searchParams.set("scope", "${scopeString}");

// OIDC Discovery Endpoint (auto-lists all active scopes):
// GET ${origin}/.well-known/openid-configuration`}
        </pre>
      </div>

      {/* Filter Controls */}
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
            All Active ({scopes.length})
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
            placeholder="Search scopes, claims, APIs..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white"
          />
        </div>
      </div>

      {/* Scope Reference Cards */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-3xl bg-slate-900/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-10 text-center text-xs text-slate-400">
          No scopes match your search.
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((sc) => (
            <article
              key={sc.slug}
              className="space-y-3.5 rounded-3xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${sc.color}22`, color: sc.color }}
                  >
                    <ScopeIcon icon={sc.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-white">
                        {sc.title}
                      </h2>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: `${SCOPE_CATEGORY_META[sc.category].color}22`,
                          color: SCOPE_CATEGORY_META[sc.category].color,
                        }}
                      >
                        {SCOPE_CATEGORY_META[sc.category].label}
                      </span>
                      {sc.sensitivity === "sensitive" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          <ShieldAlert className="h-3 w-3" />
                          Sensitive
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {sc.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <code className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-xs font-bold text-indigo-300">
                    {sc.slug}
                  </code>
                  <CopyButton value={sc.slug} label="Copy" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {/* Returned Claims */}
                <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Returned OIDC Claims
                  </div>
                  {sc.claims.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {sc.claims.map((cl) => (
                        <span
                          key={cl}
                          className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300"
                        >
                          {cl}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[11px] text-slate-500">
                      Custom app-level scope
                    </div>
                  )}
                </div>

                {/* Unlocked Endpoints */}
                <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Unlocked Endpoints / APIs
                  </div>
                  {sc.endpoints.length > 0 ? (
                    <div className="mt-2 space-y-1">
                      {sc.endpoints.map((ep) => (
                        <div
                          key={ep}
                          className="truncate font-mono text-[10px] text-cyan-300"
                        >
                          {ep}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[11px] text-slate-500">
                      Checked on OAuth token / userinfo
                    </div>
                  )}
                </div>

                {/* Used By Apps */}
                <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Used By ({sc.usedByCount || 0} App
                    {sc.usedByCount === 1 ? "" : "s"})
                  </div>
                  {sc.usedByApps && sc.usedByApps.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sc.usedByApps.map((app) =>
                        app.href ? (
                          <a
                            key={app.name}
                            href={app.href}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-300 hover:border-indigo-500"
                          >
                            <Globe className="h-2.5 w-2.5" />
                            {app.name}
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        ) : (
                          <span
                            key={app.name}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300"
                          >
                            {app.name}
                          </span>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[11px] text-slate-500">
                      Available for any OAuth client
                    </div>
                  )}
                </div>
              </div>

              {sc.usageExample && (
                <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-3.5 py-2.5 text-xs text-slate-300">
                  <strong className="text-indigo-300">Usage: </strong>
                  {sc.usageExample}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
