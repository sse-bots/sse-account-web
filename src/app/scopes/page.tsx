"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Check,
  Code2,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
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
import type {
  DiscoveredApiEndpoint,
  EndpointSourceStatus,
} from "@/lib/endpoint-discovery";

function methodBadgeClass(method: string): string {
  switch (method.toUpperCase()) {
    case "GET":
      return "border-emerald-500/35 bg-emerald-500/15 text-emerald-300";
    case "POST":
      return "border-indigo-500/35 bg-indigo-500/15 text-indigo-300";
    case "PATCH":
      return "border-amber-500/35 bg-amber-500/15 text-amber-300";
    case "PUT":
      return "border-cyan-500/35 bg-cyan-500/15 text-cyan-300";
    case "DELETE":
      return "border-rose-500/35 bg-rose-500/15 text-rose-300";
    default:
      return "border-slate-700 bg-slate-800 text-slate-300";
  }
}

export default function ScopesReferencePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"scopes" | "endpoints">("scopes");
  const [scopes, setScopes] = useState<OAuthScopeDefinition[]>([]);
  const [endpoints, setEndpoints] = useState<DiscoveredApiEndpoint[]>([]);
  const [sources, setSources] = useState<EndpointSourceStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ScopeCategory>("all");
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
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

  const loadAll = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    try {
      const [scRes, epRes] = await Promise.all([
        fetch("/api/scopes", { cache: "no-store" }),
        fetch(
          forceRefresh
            ? "/api/discovered-endpoints?refresh=1"
            : "/api/discovered-endpoints",
          { cache: "no-store" }
        ),
      ]);
      if (scRes.ok) {
        const d = await scRes.json();
        if (Array.isArray(d?.scopes)) setScopes(d.scopes);
      }
      if (epRes.ok) {
        const ed = await epRes.json();
        if (Array.isArray(ed?.endpoints)) setEndpoints(ed.endpoints);
        if (Array.isArray(ed?.sources)) setSources(ed.sources);
      }
    } catch {
      /* ignore transient fetch issues */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  function toggleSelected(slug: string) {
    if (slug === "openid") return;
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  // Map each "METHOD /path" -> scopes that enforce it
  const endpointToScopes = useMemo(() => {
    const map = new Map<string, OAuthScopeDefinition[]>();
    for (const sc of scopes) {
      for (const rawEp of sc.endpoints) {
        const clean = rawEp.trim().replace(/\s+/g, " ");
        const list = map.get(clean) || [];
        list.push(sc);
        map.set(clean, list);
      }
    }
    return map;
  }, [scopes]);

  const filteredScopes = useMemo(() => {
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

  const serviceNames = useMemo(
    () => Array.from(new Set(endpoints.map((e) => e.service))),
    [endpoints]
  );

  const filteredEndpoints = useMemo(() => {
    const q = query.trim().toLowerCase();
    return endpoints.filter((ep) => {
      if (serviceFilter !== "all" && ep.service !== serviceFilter) return false;
      if (methodFilter !== "all" && ep.method !== methodFilter) return false;
      if (!q) return true;
      return (
        ep.path.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q) ||
        ep.service.toLowerCase().includes(q) ||
        ep.description.toLowerCase().includes(q)
      );
    });
  }, [endpoints, serviceFilter, methodFilter, query]);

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
            {SITE_SETTINGS.siteName} · OAuth 2.1 &amp; Live API Directory
          </div>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Scopes &amp; Ecosystem API Reference
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Inspect active OAuth scopes alongside live API routes discovered
            directly from connected SSE apps like <strong>SSE Vault</strong>.
            Mapping a route to a scope in Scope Studio enforces it automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void loadAll(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-xs font-bold text-cyan-300 hover:border-cyan-500 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh Live APIs
          </button>
          {canManageScopes && (
            <Link
              href="/studio/scopes"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Open Scope Studio
            </Link>
          )}
        </div>
      </div>

      {/* Mode Switcher: OAuth Scopes vs Live Discovered APIs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-slate-800 bg-slate-900/80 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("scopes")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "scopes"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            OAuth Scopes ({scopes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("endpoints")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "endpoints"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Server className="h-3.5 w-3.5" />
            Live API Endpoints ({endpoints.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === "scopes"
                ? "Search scopes, claims, APIs..."
                : "Search URL path or method..."
            }
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white"
          />
        </div>
      </div>

      {activeTab === "scopes" ? (
        <>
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

          {/* Category Filter */}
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

          {/* Scope Reference Cards */}
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-3xl bg-slate-900/70"
                />
              ))}
            </div>
          ) : filteredScopes.length === 0 ? (
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-10 text-center text-xs text-slate-400">
              No scopes match your search.
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredScopes.map((sc) => (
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

                    <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Protected API Endpoints
                      </div>
                      {sc.endpoints.length > 0 ? (
                        <div className="mt-2 space-y-1.5">
                          {sc.endpoints.map((ep) => {
                            const [m, ...rest] = ep.trim().split(" ");
                            const path = rest.join(" ");
                            return (
                              <div
                                key={ep}
                                className="flex items-center gap-1.5 font-mono text-[10px]"
                              >
                                {path ? (
                                  <>
                                    <span
                                      className={`rounded border px-1 py-0.5 text-[9px] font-extrabold ${methodBadgeClass(
                                        m
                                      )}`}
                                    >
                                      {m}
                                    </span>
                                    <span className="truncate text-cyan-300">
                                      {path}
                                    </span>
                                  </>
                                ) : (
                                  <span className="truncate text-cyan-300">
                                    {ep}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="mt-1.5 text-[11px] text-slate-500">
                          Checked on OAuth token / userinfo
                        </div>
                      )}
                    </div>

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
        </>
      ) : (
        /* Live Discovered Ecosystem API Endpoints View */
        <div className="space-y-4">
          {sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Discovery Status:
              </span>
              {sources.map((src) => (
                <span
                  key={`${src.service}-${src.endpointUrl || "builtin"}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    src.ok
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                      : "border-slate-700 bg-slate-950 text-slate-400"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      src.ok ? "bg-emerald-400" : "bg-slate-500"
                    }`}
                  />
                  {src.service}
                  {src.ok ? ` · ${src.count} live` : " · built-in"}
                </span>
              ))}
            </div>
          )}

          {/* Service & HTTP Method Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setServiceFilter("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  serviceFilter === "all"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                All Apps ({endpoints.length})
              </button>
              {serviceNames.map((svc) => (
                <button
                  key={svc}
                  type="button"
                  onClick={() => setServiceFilter(svc)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    serviceFilter === svc
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                  }`}
                >
                  {svc}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1">
              {["all", "GET", "POST", "PATCH", "PUT", "DELETE"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase transition ${
                    methodFilter === m
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredEndpoints.map((ep) => {
              const key = `${ep.method} ${ep.path}`;
              const enforcing = endpointToScopes.get(key) || [];
              return (
                <div
                  key={`${ep.service}-${key}`}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-extrabold ${methodBadgeClass(
                          ep.method
                        )}`}
                      >
                        {ep.method}
                      </span>
                      <code className="break-all font-mono text-xs font-bold text-white">
                        {ep.path}
                      </code>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {ep.service}
                      </span>
                      {ep.source === "live" && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                          Live
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{ep.description}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {enforcing.length > 0 ? (
                      enforcing.map((sc) => (
                        <span
                          key={sc.slug}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {sc.slug}
                        </span>
                      ))
                    ) : (
                      <span className="rounded-full border border-slate-800 bg-slate-950 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
                        Unscoped
                      </span>
                    )}
                    <CopyButton value={key} label="" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
