"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Globe,
  Mail,
  Send,
  ShieldAlert,
} from "lucide-react";

export default function DevelopersOverviewPage() {
  const [oauthCount, setOauthCount] = useState<number | null>(null);
  const [emailCount, setEmailCount] = useState<number | null>(null);
  const [totalEmailsSent, setTotalEmailsSent] = useState<number>(0);
  const [mailProvider, setMailProvider] = useState<string>("checking...");
  const [mailConfigured, setMailConfigured] = useState<boolean>(true);
  const [sampleFrom, setSampleFrom] = useState<string>("");

  useEffect(() => {
    fetch("/api/admin/oauth-clients", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.clients)) setOauthCount(d.clients.length);
      })
      .catch(() => {});

    fetch("/api/admin/email-clients", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.clients)) {
          setEmailCount(d.clients.length);
          const sent = d.clients.reduce(
            (acc: number, c: { sentCount?: number }) =>
              acc + Number(c.sentCount || 0),
            0
          );
          setTotalEmailsSent(sent);
        }
        if (d?.mailStatus) {
          setMailProvider(String(d.mailStatus.provider || "none"));
          setMailConfigured(Boolean(d.mailStatus.configured));
          setSampleFrom(String(d.mailStatus.sampleFrom || ""));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      {/* Stat Tiles */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-300">
            <Globe className="h-3.5 w-3.5" />
            OAuth / SSO Apps
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {oauthCount === null ? "—" : oauthCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Registered OIDC &amp; OAuth2 clients
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <Mail className="h-3.5 w-3.5" />
            Email API Clients
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {emailCount === null ? "—" : emailCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {totalEmailsSent.toLocaleString()} total emails delivered
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Send className="h-3.5 w-3.5" />
            Mail Transport
          </div>
          <div className="mt-2 flex items-center gap-2 text-lg font-black uppercase text-white">
            {mailConfigured ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-rose-400" />
            )}
            <span>{mailProvider}</span>
          </div>
          <p className="mt-1 truncate font-mono text-[10px] text-slate-400">
            {sampleFrom || "Configure RESEND_API_KEY or SMTP in Vercel"}
          </p>
        </div>
      </div>

      {/* Main Feature Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          href="/developers/oauth"
          className="group flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-indigo-500/60"
        >
          <div className="space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
              <Globe className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-extrabold text-white group-hover:text-indigo-300">
              OAuth / SSO Apps
            </h2>
            <p className="text-xs leading-relaxed text-slate-400">
              Register redirect URIs, manage scopes, rotate client secrets, and
              control trusted skip-consent SSO for SSE Vault, SSE Tournament,
              SSE Nexus, and third-party apps.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400">
            Open OAuth Studio
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </div>
        </Link>

        <Link
          href="/developers/emails"
          className="group flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/70 p-6 transition hover:border-emerald-500/60"
        >
          <div className="space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-extrabold text-white group-hover:text-emerald-300">
              Central Email API (<code>/api/email</code>)
            </h2>
            <p className="text-xs leading-relaxed text-slate-400">
              Issue per-app Client IDs &amp; Secrets so SSE Vault (security
              alerts &amp; PIN resets), SSE Tournament, and other SSE apps send
              emails automatically branded with their own <code>From</code> name.
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
            Manage Email Clients
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </div>
        </Link>
      </div>

      {/* Quick Endpoint Reference */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-white">
          <Code2 className="h-4 w-4 text-indigo-400" />
          Quick Endpoint Reference
        </div>
        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              OIDC Discovery
            </div>
            <div className="mt-1 break-all font-mono text-[11px] text-indigo-300">
              GET /.well-known/openid-configuration
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Central First-Party Email API
            </div>
            <div className="mt-1 break-all font-mono text-[11px] text-emerald-300">
              POST /api/email (x-client-id + x-client-secret)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
