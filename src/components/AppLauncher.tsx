"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  ExternalLink,
  KeyRound,
  LayoutGrid,
  QrCode,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { SITE_SETTINGS } from "@/lib/site-settings";

export function AppLauncher({ align = "right" }: { align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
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

  const appItems = [
    {
      name: "SSE Accounts",
      subtitle: "Identity & 2FA",
      href: "/account",
      external: false,
      color: "#22c55e",
      icon: ShieldCheck,
    },
    {
      name: "SSE Nexus",
      subtitle: "Bot Hub",
      href: SITE_SETTINGS.links.nexusAppUrl,
      external: true,
      color: "#10b981",
      icon: Bot,
    },
    {
      name: "SSE Tournament",
      subtitle: "Brackets & Events",
      href: SITE_SETTINGS.links.tournamentAppUrl,
      external: true,
      color: "#f97316",
      icon: Trophy,
    },
    {
      name: "SSE Vault",
      subtitle: "Passwords & TOTP",
      href: SITE_SETTINGS.links.vaultAppUrl,
      external: true,
      color: "#6366f1",
      icon: KeyRound,
    },
    {
      name: "Device Login",
      subtitle: "QR / 6-Char Code",
      href: "/device",
      external: false,
      color: "#0ea5e9",
      icon: QrCode,
    },
  ].filter((item) => Boolean(item.href));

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
              {appItems.map((app) => {
                const Icon = app.icon;
                const inner = (
                  <div className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 text-left transition hover:border-indigo-500/60 hover:bg-slate-900">
                    <div className="flex w-full items-center justify-between">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${app.color}22`,
                          color: app.color,
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {app.external && (
                        <ExternalLink className="h-3 w-3 text-slate-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">
                        {app.name}
                      </div>
                      <div className="truncate text-[10px] text-slate-400">
                        {app.subtitle}
                      </div>
                    </div>
                  </div>
                );

                return app.external ? (
                  <a
                    key={app.name}
                    href={app.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setOpen(false)}
                  >
                    {inner}
                  </a>
                ) : (
                  <Link
                    key={app.name}
                    href={app.href}
                    onClick={() => setOpen(false)}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
