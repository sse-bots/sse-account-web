"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  ExternalLink,
  Globe,
  KeyRound,
  LayoutGrid,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trophy,
} from "lucide-react";
import { SITE_SETTINGS } from "@/lib/site-settings";
import type { EcosystemIconKind, SseEcosystemApp } from "@/lib/ecosystem-apps";

function getIconComponent(kind: EcosystemIconKind) {
  switch (kind) {
    case "vault":
      return KeyRound;
    case "tournament":
      return Trophy;
    case "nexus":
      return Bot;
    case "store":
      return ShoppingBag;
    default:
      return Globe;
  }
}

export function AppLauncher({ align = "right" }: { align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const [apps, setApps] = useState<SseEcosystemApp[]>([]);
  const [loaded, setLoaded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const loadApps = useCallback(async () => {
    try {
      const res = await fetch("/api/apps", { cache: "no-store" });
      if (res.ok) {
        const j = (await res.json()) as { apps?: SseEcosystemApp[] };
        if (Array.isArray(j.apps)) {
          setApps(j.apps);
        }
      }
    } catch {
      /* ignore transient errors */
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  useEffect(() => {
    if (!open) return;
    void loadApps();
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
  }, [open, loadApps]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="SSE App Launcher"
        title="SSE Ecosystem Apps"
        className={`inline-flex items-center justify-center rounded-xl border p-2 text-xs font-semibold transition active:scale-95 ${
          open
            ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
            : "border-slate-800 bg-slate-900/90 text-slate-300 hover:border-indigo-500/60 hover:text-white"
        }`}
      >
        <LayoutGrid className="h-4 w-4" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/35 lg:hidden"
            onClick={() => setOpen(false)}
          />
          <div
            className={`animate-sheet-up fixed right-3 top-[calc(var(--sse-header-height)+0.5rem)] z-50 w-[min(18.5rem,calc(100vw-1.5rem))] rounded-2xl border border-slate-700/90 bg-[#0b1120] p-3 shadow-2xl lg:absolute lg:top-11 lg:w-72 ${
              align === "right"
                ? "lg:right-0 lg:left-auto"
                : "lg:left-0 lg:right-auto"
            }`}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {SITE_SETTINGS.brandPrefix} Ecosystem
              </span>
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[9px] font-bold text-indigo-300">
                SSO Ready
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {/* Built-in SSE Accounts */}
              <Link href="/account" onClick={() => setOpen(false)}>
                <div className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900">
                  <div className="flex w-full items-center justify-between">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "#22c55e22", color: "#22c55e" }}
                    >
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="w-full min-w-0">
                    <div className="truncate text-xs font-bold text-white">
                      {SITE_SETTINGS.siteName}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      Identity &amp; 2FA
                    </div>
                  </div>
                </div>
              </Link>

              {/* Dynamically Discovered First-Party SSE OAuth Apps */}
              {apps.map((app) => {
                const Icon = getIconComponent(app.iconKind);
                return (
                  <a
                    key={app.clientId}
                    href={app.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setOpen(false)}
                  >
                    <div className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900">
                      <div className="flex w-full items-center justify-between">
                        {app.icon ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={app.icon}
                            alt={app.name}
                            className="h-8 w-8 rounded-lg object-cover"
                          />
                        ) : (
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg"
                            style={{
                              backgroundColor: `${app.accent}22`,
                              color: app.accent,
                            }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                        )}
                        <ExternalLink className="h-3 w-3 text-slate-500" />
                      </div>
                      <div className="w-full min-w-0">
                        <div className="truncate text-xs font-bold text-white">
                          {app.name}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {app.badge}
                        </div>
                      </div>
                    </div>
                  </a>
                );
              })}

              {/* Built-in Device Login */}
              <Link href="/device" onClick={() => setOpen(false)}>
                <div className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900">
                  <div className="flex w-full items-center justify-between">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: "#0ea5e922", color: "#0ea5e9" }}
                    >
                      <QrCode className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="w-full min-w-0">
                    <div className="truncate text-xs font-bold text-white">
                      Device Login
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      QR / 6-Char Code
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            {loaded && apps.length === 0 && (
              <div className="mt-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-2.5 py-2 text-[10px] text-slate-400">
                Trusted 1st-Party OAuth apps registered in{" "}
                <strong className="text-slate-200">Developers → OAuth</strong>{" "}
                appear here automatically.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
