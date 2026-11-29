"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Loader2,
  Lock,
  Plus,
  Save,
  Shield,
  Tag,
  X,
} from "lucide-react";
import { ColorPickerField } from "@/components/ColorPickerField";

interface RoleRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  priority: number;
  permissions: string[];
  isSystem: boolean;
}

interface PermOption {
  key: string;
  label: string;
  description: string;
  group: string;
}

const ROLE_SWATCHES = [
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f43f5e",
  "#06b6d4",
  "#84cc16",
  "#f97316",
];

export function RoleForm({ editSlug }: { editSlug?: string }) {
  const router = useRouter();
  const isEdit = Boolean(editSlug);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [availablePerms, setAvailablePerms] = useState<PermOption[]>([]);

  const [isSystem, setIsSystem] = useState(false);
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [priority, setPriority] = useState(40);
  const [permissions, setPermissions] = useState<string[]>(["profile:edit"]);
  const [customPerm, setCustomPerm] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLockedSuperRole = slug === "admin" || slug === "head";

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/roles", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.availablePermissions)) {
          setAvailablePerms(d.availablePermissions);
        }
        if (editSlug) {
          const list = (d?.roles || []) as RoleRow[];
          const found = list.find(
            (r) => r.slug.toLowerCase() === editSlug.toLowerCase()
          );
          if (!found) {
            setNotFound(true);
            return;
          }
          setSlug(found.slug);
          setName(found.name);
          setDescription(found.description || "");
          setColor(found.color || "#6366f1");
          setPriority(found.priority ?? 30);
          setPermissions(found.permissions || []);
          setIsSystem(found.isSystem);
        }
      })
      .catch(() => setError("Could not load roles metadata."))
      .finally(() => setLoading(false));
  }, [editSlug]);

  function togglePerm(key: string) {
    if (isLockedSuperRole) return;
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  }

  function addCustomPerm() {
    const clean = customPerm.trim().toLowerCase().replace(/\s+/g, "_");
    if (!clean || clean === "*") return;
    if (!permissions.includes(clean)) {
      setPermissions((prev) => [...prev, clean]);
    }
    setCustomPerm("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/roles", {
        method: isEdit ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                slug: editSlug,
                name: name.trim(),
                description: description.trim(),
                color,
                priority: Number(priority) || 30,
                permissions,
              }
            : {
                name: name.trim(),
                slug: slug.trim() || undefined,
                description: description.trim(),
                color,
                priority: Number(priority) || 30,
                permissions,
              }
        ),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not save role.");
        return;
      }
      router.push("/studio/roles");
      router.refresh();
    } catch {
      setError("Network error while saving role.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-800/70" />
        <div className="h-96 animate-pulse rounded-3xl bg-slate-900/70" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-9 w-9 text-amber-400" />
        <h2 className="text-lg font-extrabold text-white">Role Not Found</h2>
        <Link
          href="/studio/roles"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Roles Studio
        </Link>
      </div>
    );
  }

  const knownKeys = new Set(availablePerms.map((p) => p.key));
  const customOnlyPerms = permissions.filter((p) => p !== "*" && !knownKeys.has(p));

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/studio/roles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Roles Studio
        </Link>
        <h2 className="mt-1 text-xl font-extrabold text-white">
          {isEdit ? `Edit Role · ${name || slug}` : "Create Custom Role"}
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
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="space-y-5 lg:col-span-8">
          <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <h3 className="text-sm font-extrabold text-white">
              1. Role Identity &amp; Hierarchy
            </h3>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Role Display Name *
                </label>
                <input
                  required
                  maxLength={48}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tournament Host"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Role Slug {isEdit ? "(locked)" : "(auto if blank)"}
                </label>
                <input
                  disabled={isEdit}
                  maxLength={40}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. tournament_host"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Description
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What responsibilities or privileges does this role grant?"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Hierarchy Priority (1–99)
                </label>
                <input
                  type="number"
                  min={1}
                  max={isLockedSuperRole ? 120 : 99}
                  disabled={isSystem}
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-white disabled:opacity-60"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Higher priority roles appear first on profiles and OIDC tokens.
                </p>
              </div>
            </div>

            <ColorPickerField
              label="Role Badge Colour"
              value={color}
              onChange={setColor}
              presets={ROLE_SWATCHES}
            />
          </section>

          <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-extrabold text-white">
                  2. Assigned Permissions ({permissions.length})
                </h3>
              </div>
              {isLockedSuperRole && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                  <Lock className="h-3 w-3" />
                  Wildcard (*) Locked
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {availablePerms.map((p) => {
                const active =
                  permissions.includes("*") || permissions.includes(p.key);
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={isLockedSuperRole}
                    onClick={() => togglePerm(p.key)}
                    className={`flex items-start justify-between gap-2.5 rounded-2xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-500/60 bg-indigo-500/10"
                        : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                    } disabled:opacity-65`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">
                        {p.label}
                      </div>
                      <code className="text-[10px] text-indigo-300">{p.key}</code>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {p.description}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        active
                          ? "border-indigo-400 bg-indigo-500 text-white"
                          : "border-slate-700"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {!isLockedSuperRole && (
              <div className="space-y-2 pt-1">
                {customOnlyPerms.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {customOnlyPerms.map((cp) => (
                      <span
                        key={cp}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2 py-1 font-mono text-[11px] text-indigo-300"
                      >
                        {cp}
                        <button type="button" onClick={() => togglePerm(cp)}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={customPerm}
                    onChange={(e) => setCustomPerm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomPerm();
                      }
                    }}
                    placeholder="Add custom permission key (e.g. rolelogic:admin)..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomPerm}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:border-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              </div>
            )}
          </section>

          <div className="flex flex-wrap justify-end gap-2.5">
            <Link
              href="/studio/roles"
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
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isEdit ? "Save Role Changes" : "Create Role"}
            </button>
          </div>
        </div>

        {/* Live Role Preview */}
        <aside className="lg:col-span-4">
          <div className="sticky top-6 space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Live Role Preview
            </div>
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/90 p-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold"
                  style={{
                    borderColor: `${color}88`,
                    backgroundColor: `${color}1f`,
                    color,
                  }}
                >
                  <Tag className="h-3.5 w-3.5" />
                  {name || "Role Name"}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  P{priority}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {description || "Role description appears in Admin & OIDC views."}
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
