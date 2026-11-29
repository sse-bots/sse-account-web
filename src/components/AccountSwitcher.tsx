"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronUp,
  Loader2,
  LogOut,
  Plus,
  Users,
} from "lucide-react";
import { authClient, signOut } from "@/lib/auth-client";
import { useAuth } from "@/components/AuthContext";
import { VerifiedBadge } from "@/components/VerifiedBadge";

interface DeviceSessionItem {
  session: {
    id?: string;
    token: string;
    userId: string;
  };
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export function AccountSwitcher({
  onActionDone,
  compact = false,
}: {
  onActionDone?: () => void;
  compact?: boolean;
}) {
  const { user, clearUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [sessions, setSessions] = useState<DeviceSessionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [switchingToken, setSwitchingToken] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function loadDeviceSessions() {
    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ms = (authClient as any).multiSession;
      if (!ms?.listDeviceSessions) return;
      const res = await ms.listDeviceSessions();
      if (Array.isArray(res?.data)) {
        setSessions(res.data as DeviceSessionItem[]);
      }
    } catch {
      // ignore if single session
    } finally {
      setLoading(false);
    }
  }

  function toggleMenu() {
    const next = !open;
    setOpen(next);
    if (next) void loadDeviceSessions();
  }

  async function switchAccount(sessionToken: string) {
    setSwitchingToken(sessionToken);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ms = (authClient as any).multiSession;
      await ms.setActive({ sessionToken });
      setOpen(false);
      onActionDone?.();
      window.location.reload();
    } finally {
      setSwitchingToken(null);
    }
  }

  async function handleSignOut() {
    setOpen(false);
    onActionDone?.();
    try {
      await signOut();
    } finally {
      clearUser();
      window.location.assign("/");
    }
  }

  if (!user) return null;

  return (
    <div ref={rootRef} className="relative w-full">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-2">
        <button
          type="button"
          onClick={toggleMenu}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name}
              className="h-8 w-8 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-xs font-semibold text-white">
              <span className="truncate">{user.name}</span>
              <VerifiedBadge
                verification={user.verification}
                accountName={user.name}
                size="sm"
                interactive={false}
              />
            </div>
            <div className="truncate text-[10px] text-slate-400">
              {user.email}
            </div>
          </div>
          <ChevronUp
            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {!compact && (
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div
          className={`animate-sheet-up z-50 w-full rounded-2xl border border-slate-700/90 bg-[#0b1120] p-2 shadow-2xl ${
            compact
              ? "mt-2"
              : "absolute bottom-full left-0 mb-2"
          }`}
        >
          <div className="flex items-center justify-between px-2 py-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Users className="h-3 w-3 text-indigo-400" />
              Switch Account
            </span>
            {loading && <Loader2 className="h-3 w-3 animate-spin text-slate-400" />}
          </div>

          <div className="mt-1 max-h-48 space-y-1 overflow-y-auto">
            {sessions.length <= 1 ? (
              <div className="rounded-xl bg-slate-950/70 px-2.5 py-2 text-[11px] text-slate-400">
                Signed in as <strong className="text-white">{user.name}</strong>.
                Add another account below to switch without logging out.
              </div>
            ) : (
              sessions.map((item) => {
                const isCurrent = item.user.id === user.userId;
                const displayName = item.user.name || item.user.email || "SSE User";
                return (
                  <button
                    key={item.session.token}
                    type="button"
                    disabled={isCurrent || switchingToken !== null}
                    onClick={() => void switchAccount(item.session.token)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                      isCurrent
                        ? "bg-indigo-600/20 text-white"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {item.user.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.user.image}
                          alt={displayName}
                          className="h-6 w-6 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                          {displayName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{displayName}</div>
                        <div className="truncate text-[10px] text-slate-400">
                          {item.user.email}
                        </div>
                      </div>
                    </div>

                    {switchingToken === item.session.token ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-400" />
                    ) : isCurrent ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
            <Link
              href="/sign-in?addAccount=1"
              onClick={() => {
                setOpen(false);
                onActionDone?.();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-slate-800/80"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Another SSE Account
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
