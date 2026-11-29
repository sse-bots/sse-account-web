"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  Globe,
  Loader2,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { ScopeIcon } from "@/components/ScopeIcon";
import {
  SCOPE_CATEGORY_META,
  SCOPE_COLOR_SWATCHES,
  SCOPE_ICON_OPTIONS,
  type OAuthScopeDefinition,
  type ScopeCategory,
  type ScopeSensitivity,
} from "@/lib/scope-constants";

export default function ScopeStudioPage() {
  const [scopes, setScopes] = useState<OAuthScopeDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ScopeCategory>("all");

  const [showEditor, setShowEditor] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editingIsSystem, setEditingIsSystem] = useState(false);

  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ScopeCategory>("apps");
  const [icon, setIcon] = useState("shield-check");
  const [color, setColor] = useState("#6366f1");
  const [sensitivity, setSensitivity] = useState<ScopeSensitivity>("standard");
  const [claimsInput, setClaimsInput] = useState("");
  const [endpointsInput, setEndpointsInput] = useState("");
  const [usageExample, setUsageExample] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [sortOrder, setSortOrder] = useState(100);

  const [saving, setSaving] = useState(false);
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

  function openCreate() {
    setEditingSlug(null);
    setEditingIsSystem(false);
    setSlug("sse:");
    setTitle("");
    setDescription("");
    setCategory("apps");
    setIcon("sparkles");
    setColor("#6366f1");
    setSensitivity("standard");
    setClaimsInput("");
    setEndpointsInput("");
    setUsageExample("");
    setEnabled(true);
    setSortOrder(100);
    setError(null);
    setShowEditor(true);
  }

  function openEdit(sc: OAuthScopeDefinition) {
    setEditingSlug(sc.slug);
    setEditingIsSystem(sc.isSystem);
    setSlug(sc.slug);
    setTitle(sc.title);
    setDescription(sc.description);
    setCategory(sc.category);
    setIcon(sc.icon);
    setColor(sc.color);
    setSensitivity(sc.sensitivity);
    setClaimsInput(sc.claims.join(", "));
    setEndpointsInput(sc.endpoints.join(", "));
    setUsageExample(sc.usageExample);
    setEnabled(sc.enabled);
    setSortOrder(sc.sortOrder);
    setError(null);
    setShowEditor(true);
  }

  function splitCsv(raw: string): string[] {
    return raw
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        slug: (editingSlug || slug).trim(),
        title: title.trim(),
        description: description.trim(),
        category,
        icon,
        color,
        sensitivity,
        claims: splitCsv(claimsInput),
        endpoints: splitCsv(endpointsInput),
        usageExample: usageExample.trim(),
        enabled,
        sortOrder: Number(sortOrder) || 100,
      };
      const res = await fetch("/api/admin/scopes", {
        method: editingSlug ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not save scope.");
        return;
      }
      setShowEditor(false);
      flash(
        editingSlug
          ? `Updated scope "${editingSlug}" — synced live with OIDC & Consent.`
          : `Created scope "${j.slug}" — ready to assign in OAuth Apps!`
      );
      await load();
    } finally {
      setSaving(false);
    }
  }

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
        sc.claims.some((c) => c.toLowerCase().includes(q))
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
            Define OAuth 2.1 / OIDC scopes just like Badges Studio. Changes sync
            live to <code>/.well-known/openid-configuration</code>,{" "}
            <strong>OAuth Apps</strong>, <strong>Consent Screens</strong>, and
            the public <strong>Scopes Reference</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/scopes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-500"
          >
            <BookOpen className="h-4 w-4 text-emerald-400" />
            View Public Docs
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            New Scope
          </button>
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

      {/* Create / Edit Scope Studio Form + Live Consent Preview */}
      {showEditor && (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-6 rounded-3xl border border-indigo-500/45 bg-slate-900/85 p-5 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">
                {editingSlug ? `Edit Scope: ${editingSlug}` : "Create Custom OAuth Scope"}
              </h3>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Scope Slug *
                </label>
                <input
                  required
                  disabled={Boolean(editingSlug)}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. sse:tournaments"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 font-mono text-xs text-white disabled:opacity-60"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Display Title (Shown on Consent) *
                </label>
                <input
                  required
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Tournament Management"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Consent Screen Description *
              </label>
              <textarea
                required
                rows={2}
                maxLength={260}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Plain-English explanation of what granting this scope allows an app to read or do."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ScopeCategory)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  {(Object.keys(SCOPE_CATEGORY_META) as ScopeCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {SCOPE_CATEGORY_META[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Sensitivity Level
                </label>
                <select
                  value={sensitivity}
                  onChange={(e) =>
                    setSensitivity(e.target.value as ScopeSensitivity)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                >
                  <option value="standard">Standard</option>
                  <option value="sensitive">Sensitive (Highlighted)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Sort Order
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                />
              </div>
            </div>

            {/* Icon & Colour Pickers */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Icon
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SCOPE_ICON_OPTIONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      title={ic}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                        icon === ic
                          ? "border-indigo-400 bg-indigo-500/25 text-white"
                          : "border-slate-800 bg-slate-950 text-slate-400 hover:text-white"
                      }`}
                    >
                      <ScopeIcon icon={ic} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Accent Colour
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {SCOPE_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => setColor(sw)}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
                        color === sw
                          ? "scale-110 border-white"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: sw }}
                    >
                      {color === sw && <Check className="h-3.5 w-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Claims, Endpoints & Usage */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Returned OIDC Claims (comma-separated)
                </label>
                <input
                  value={claimsInput}
                  onChange={(e) => setClaimsInput(e.target.value)}
                  placeholder="e.g. sse_roles, sse_permissions"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Unlocked API Endpoints (comma-separated)
                </label>
                <input
                  value={endpointsInput}
                  onChange={(e) => setEndpointsInput(e.target.value)}
                  placeholder="e.g. GET /api/sso/discord/guilds"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Developer Usage Notes (Shown on /scopes Reference)
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={usageExample}
                onChange={(e) => setUsageExample(e.target.value)}
                placeholder="Explain which SSE apps should request this scope and what it unlocks."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white"
              />
            </div>

            {editingSlug !== "openid" && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Active (advertised in OIDC discovery &amp; selectable in OAuth Apps)
              </label>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editingSlug ? "Save Scope" : "Create Scope"}
              </button>
            </div>
          </div>

          {/* Right Column: Live Consent Screen Preview */}
          <div className="space-y-3 lg:col-span-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Live Consent Screen Preview
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${color}22`, color }}
                >
                  <ScopeIcon icon={icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-white">
                      {title || "Scope Title"}
                    </span>
                    {sensitivity === "sensitive" && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                        <ShieldAlert className="h-2.5 w-2.5" />
                        Sensitive
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    {description ||
                      "This description appears to users when an app requests permission."}
                  </p>
                  <div className="mt-2 inline-block rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-indigo-300">
                    {slug || "sse:example"}
                  </div>
                </div>
              </div>

              {editingIsSystem && (
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-[10px] text-slate-400">
                  <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                  System scope slug is protected, but you can customize its title,
                  description, icon, colour, and docs anytime.
                </div>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Search + Category Filter Bar */}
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
            placeholder="Search scope or claim..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white"
          />
        </div>
      </div>

      {/* Scopes List */}
      {loading ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {[0, 1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-3xl bg-slate-900/70"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((sc) => (
            <div
              key={sc.slug}
              className={`flex flex-col justify-between gap-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-5 ${
                sc.enabled ? "" : "opacity-65"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${sc.color}22`, color: sc.color }}
                    >
                      <ScopeIcon icon={sc.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-extrabold text-white">
                          {sc.title}
                        </span>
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
                      <div className="mt-1 flex items-center gap-1.5">
                        <code className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-indigo-300">
                          {sc.slug}
                        </code>
                        <CopyButton value={sc.slug} label="" className="px-2 py-1" />
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {sc.slug !== "openid" && (
                      <button
                        type="button"
                        disabled={busySlug === sc.slug}
                        onClick={() => void toggleEnabled(sc)}
                        className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:border-indigo-500"
                      >
                        {sc.enabled ? "Disable" : "Enable"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(sc)}
                      title="Edit scope"
                      className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:border-indigo-500 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {!sc.isSystem && (
                      <button
                        type="button"
                        disabled={busySlug === sc.slug}
                        onClick={() => void deleteScope(sc)}
                        title="Delete scope"
                        className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-rose-400 hover:border-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {sc.description}
                </p>

                {sc.claims.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-[10px] font-bold uppercase text-slate-500">
                      Claims:
                    </span>
                    {sc.claims.map((cl) => (
                      <span
                        key={cl}
                        className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300"
                      >
                        {cl}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5 text-indigo-400" />
                  Used by <strong className="text-white">{sc.usedByCount || 0}</strong>{" "}
                  OAuth app(s)
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: `${SCOPE_CATEGORY_META[sc.category].color}1f`,
                    color: SCOPE_CATEGORY_META[sc.category].color,
                  }}
                >
                  {SCOPE_CATEGORY_META[sc.category].label}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
