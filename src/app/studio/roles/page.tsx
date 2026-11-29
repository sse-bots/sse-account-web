"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
} from "lucide-react";

interface RoleRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  priority: number;
  permissions: string[];
  isSystem: boolean;
  userCount: number;
}

export default function RolesStudioListPage() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/roles", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setRoles(j.roles || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function deleteRole(r: RoleRow) {
    if (r.isSystem) return;
    if (!confirm(`Delete custom role "${r.name}"? It will be removed from all assigned users.`)) {
      return;
    }
    setBusySlug(r.slug);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/roles?slug=${encodeURIComponent(r.slug)}`,
        { method: "DELETE", credentials: "include" }
      );
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not delete role.");
        return;
      }
      setToast(`Deleted role "${r.name}".`);
      window.setTimeout(() => setToast(null), 3000);
      await load();
    } finally {
      setBusySlug(null);
    }
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? roles.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.slug.toLowerCase().includes(q) ||
          r.permissions.some((p) => p.toLowerCase().includes(q))
      )
    : roles;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Tag className="h-5 w-5 text-amber-400" />
            Roles Studio ({roles.length})
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Create and manage custom SSE RBAC roles, colours, hierarchy priority,
            and permission keys.
          </p>
        </div>

        <Link
          href="/studio/roles/new"
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 sm:self-center"
        >
          <Plus className="h-4 w-4" />
          New Role
        </Link>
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

      <div className="relative sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search roles or permissions..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-3xl bg-slate-900/70" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((r) => (
            <div
              key={r.slug}
              className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold"
                    style={{
                      borderColor: `${r.color}88`,
                      backgroundColor: `${r.color}1f`,
                      color: r.color,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: r.color }}
                    />
                    {r.name}
                  </span>
                  <code className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    {r.slug}
                  </code>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    P{r.priority}
                  </span>
                  {r.isSystem && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-300">
                      <Lock className="h-2.5 w-2.5" />
                      System
                    </span>
                  )}
                </div>

                {r.description && (
                  <p className="text-xs leading-relaxed text-slate-300">
                    {r.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {r.permissions.map((p) => (
                    <span
                      key={p}
                      className="rounded-md bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-indigo-300"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <Users className="h-3.5 w-3.5 text-indigo-400" />
                  <strong className="text-white">{r.userCount}</strong> member(s)
                </span>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/studio/roles/${encodeURIComponent(r.slug)}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  {!r.isSystem && (
                    <button
                      type="button"
                      disabled={busySlug === r.slug}
                      onClick={() => void deleteRole(r)}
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
