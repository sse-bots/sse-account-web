"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Edit3,
  Lock,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { BadgeArtwork } from "@/components/BadgeArtwork";
import type { BadgeCategory, BadgeRarity } from "@/lib/badges";

interface BadgeRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  howToEarn: string;
  icon: string;
  imageUrl: string | null;
  color: string;
  rarity: BadgeRarity;
  category: BadgeCategory;
  isAuto: boolean;
  isSystem: boolean;
  isLegacy: boolean;
}

export default function BadgesStudioListPage() {
  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/badges", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setBadges(j.badges || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function deleteBadge(b: BadgeRow) {
    if (b.isSystem) return;
    if (!confirm(`Delete badge "${b.name}"? It will be removed from all user profiles.`)) {
      return;
    }
    setBusySlug(b.slug);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/badges?slug=${encodeURIComponent(b.slug)}`,
        { method: "DELETE", credentials: "include" }
      );
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not delete badge.");
        return;
      }
      setToast(`Deleted badge "${b.name}".`);
      window.setTimeout(() => setToast(null), 3000);
      await load();
    } finally {
      setBusySlug(null);
    }
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? badges.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.slug.toLowerCase().includes(q) ||
          b.rarity.toLowerCase().includes(q)
      )
    : badges;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Award className="h-5 w-5 text-violet-400" />
            Badges Studio ({badges.length})
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Design custom profile achievement badges, artwork, colours, and
            rarities.
          </p>
        </div>

        <Link
          href="/studio/badges/new"
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 sm:self-center"
        >
          <Plus className="h-4 w-4" />
          New Badge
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
          placeholder="Search badges..."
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
          {filtered.map((b) => (
            <div
              key={b.slug}
              className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <BadgeArtwork
                    slug={b.slug}
                    name={b.name}
                    icon={b.icon}
                    imageUrl={b.imageUrl}
                    color={b.color}
                    rarity={b.rarity}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-extrabold text-white">
                        {b.name}
                      </h3>
                      {b.isSystem && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-800 px-2 py-0.5 text-[9px] font-bold uppercase text-slate-300">
                          <Lock className="h-2.5 w-2.5" />
                          System
                        </span>
                      )}
                      {b.isAuto && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                          Auto
                        </span>
                      )}
                    </div>
                    <code className="inline-block rounded bg-slate-950 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      {b.slug}
                    </code>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {b.description}
                </p>
                {b.howToEarn && (
                  <div className="text-[11px] text-slate-400">
                    <strong className="text-slate-300">How to earn:</strong>{" "}
                    {b.howToEarn}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase">
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-slate-300">
                    {b.rarity}
                  </span>
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-indigo-300">
                    {b.category}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/studio/badges/${encodeURIComponent(b.slug)}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-indigo-500 hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  {!b.isSystem && (
                    <button
                      type="button"
                      disabled={busySlug === b.slug}
                      onClick={() => void deleteBadge(b)}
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
