"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Fingerprint,
  Loader2,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface PasskeyRow {
  id: string;
  name?: string | null;
  deviceType?: string | null;
  backedUp?: boolean | null;
  createdAt?: string | Date | null;
}

export function PasskeyManager({
  onUpdated,
}: {
  onUpdated?: () => Promise<void> | void;
}) {
  const [passkeys, setPasskeys] = useState<PasskeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pk = (authClient as any).passkey;
      if (!pk?.listUserPasskeys) return;
      const res = await pk.listUserPasskeys();
      if (Array.isArray(res?.data)) {
        setPasskeys(res.data as PasskeyRow[]);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAddPasskey(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (typeof window === "undefined" || !("PublicKeyCredential" in window)) {
        setMsg({
          type: "err",
          text: "Your current browser or WebView does not support WebAuthn Passkeys.",
        });
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pk = (authClient as any).passkey;
      const res = await pk.addPasskey({
        name: newName.trim() || "My Device Passkey",
      });
      if (res?.error) {
        setMsg({
          type: "err",
          text: res.error.message || "Passkey registration was cancelled or failed.",
        });
        return;
      }
      setNewName("");
      setShowAdd(false);
      setMsg({
        type: "ok",
        text: "Passkey registered! You can now sign in with Fingerprint, Face ID, or Security Key.",
      });
      await load();
      await onUpdated?.();
    } catch (err) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not register passkey.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRename(id: string) {
    if (!editName.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pk = (authClient as any).passkey;
      const res = await pk.updatePasskey({ id, name: editName.trim() });
      if (res?.error) {
        setMsg({ type: "err", text: res.error.message || "Rename failed." });
        return;
      }
      setEditingId(null);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(row: PasskeyRow) {
    if (!confirm(`Remove passkey "${row.name || "Device Passkey"}"?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pk = (authClient as any).passkey;
      const res = await pk.deletePasskey({ id: row.id });
      if (res?.error) {
        setMsg({ type: "err", text: res.error.message || "Delete failed." });
        return;
      }
      setMsg({ type: "ok", text: "Passkey removed." });
      await load();
      await onUpdated?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Fingerprint className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white">
                Passkeys (Fingerprint / Face ID)
              </h2>
              {passkeys.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  {passkeys.length} Active
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Sign in passwordlessly with Android Fingerprint, Face ID, Windows
              Hello, or a YubiKey. Adds +15% to your Security Score.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAdd((v) => !v);
            setMsg(null);
          }}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 sm:self-center"
        >
          {showAdd ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showAdd ? "Cancel" : "Add Passkey"}
        </button>
      </div>

      {msg && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
            msg.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-300"
          }`}
        >
          {msg.type === "ok" && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddPasskey}
          className="flex flex-col gap-2.5 rounded-2xl border border-indigo-500/40 bg-slate-950/80 p-4 sm:flex-row"
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={48}
            placeholder="Label this device (e.g. Pixel Phone, Windows Laptop)"
            className="min-w-0 flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Fingerprint className="h-3.5 w-3.5" />
            )}
            Register Device
          </button>
        </form>
      )}

      {loading ? (
        <div className="py-4 text-center text-xs text-slate-400">
          Loading registered passkeys...
        </div>
      ) : passkeys.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
          No passkeys registered yet. Add one for phishing-resistant, one-tap sign-in.
        </div>
      ) : (
        <div className="space-y-2">
          {passkeys.map((pk) => {
            const isEditing = editingId === pk.id;
            return (
              <div
                key={pk.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-indigo-400">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          maxLength={48}
                          className="w-44 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRename(pk.id)}
                          className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-xs font-bold text-white">
                          {pk.name || "Device Passkey"}
                        </span>
                        {pk.backedUp && (
                          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[9px] font-bold text-indigo-300">
                            Synced
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">
                      {pk.deviceType ? `${pk.deviceType} · ` : ""}
                      Added{" "}
                      {pk.createdAt
                        ? new Date(pk.createdAt).toLocaleDateString()
                        : "recently"}
                    </div>
                  </div>
                </div>

                {!isEditing && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(pk.id);
                        setEditName(pk.name || "");
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:border-indigo-500 hover:text-white"
                      title="Rename passkey"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(pk)}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                      title="Remove passkey"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
