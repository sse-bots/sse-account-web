"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Mail,
  Megaphone,
  Save,
  ShieldAlert,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import type { NotificationChannel } from "@/lib/account-features";

const CHANNELS: Array<{ value: NotificationChannel; label: string }> = [
  { value: "both", label: "Email + Discord DM" },
  { value: "email", label: "Email Only" },
  { value: "discord_dm", label: "Discord DM Only" },
  { value: "muted", label: "Muted" },
];

export default function AccountNotificationsPage() {
  const { user, refreshUser } = useAuth();
  const [securityAlerts, setSecurityAlerts] = useState<NotificationChannel>("both");
  const [tournamentUpdates, setTournamentUpdates] =
    useState<NotificationChannel>("discord_dm");
  const [systemAnnouncements, setSystemAnnouncements] =
    useState<NotificationChannel>("email");
  const [newDeviceLoginEmail, setNewDeviceLoginEmail] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.notifications) return;
    setSecurityAlerts(user.notifications.securityAlerts);
    setTournamentUpdates(user.notifications.tournamentUpdates);
    setSystemAnnouncements(user.notifications.systemAnnouncements);
    setNewDeviceLoginEmail(user.notifications.newDeviceLoginEmail);
  }, [user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/account/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          securityAlerts,
          tournamentUpdates,
          systemAnnouncements,
          newDeviceLoginEmail,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not save notification preferences.");
        return;
      }
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Network error while saving preferences.");
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  const categories = [
    {
      title: "Security & Sign-In Alerts",
      desc: "New device logins, password changes, 2FA updates, and OAuth app authorizations.",
      icon: ShieldAlert,
      color: "text-amber-400",
      value: securityAlerts,
      set: setSecurityAlerts,
    },
    {
      title: "Tournament & Giveaway Updates",
      desc: "Match week schedules, bracket updates, and giveaway winner alerts from SSE bots.",
      icon: Trophy,
      color: "text-emerald-400",
      value: tournamentUpdates,
      set: setTournamentUpdates,
    },
    {
      title: "System Announcements",
      desc: "Platform updates, new SSE apps, maintenance notices, and feature releases.",
      icon: Megaphone,
      color: "text-indigo-400",
      value: systemAnnouncements,
      set: setSystemAnnouncements,
    },
  ];

  return (
    <form
      onSubmit={handleSave}
      className="space-y-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6"
    >
      <div>
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-indigo-400" />
          <h2 className="text-base font-bold text-white">
            Notification Preferences Center
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Choose how SSE Accounts, <code>/api/email</code>, and SSE Discord bots
          contact you. Discord DM delivery requires a linked Discord account.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <div
              key={cat.title}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900">
                  <Icon className={`h-5 w-5 ${cat.color}`} />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{cat.title}</div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{cat.desc}</p>
                </div>
              </div>

              <select
                value={cat.value}
                onChange={(e) => cat.set(e.target.value as NotificationChannel)}
                className="w-full shrink-0 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-white sm:w-48"
              >
                {CHANNELS.map((ch) => (
                  <option key={ch.value} value={ch.value}>
                    {ch.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">
              Email me immediately on new device sign-ins
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Sends an instant security alert to <strong>{user.email}</strong>{" "}
              whenever someone signs in from an unrecognized browser or device.
            </p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={newDeviceLoginEmail}
          onChange={(e) => setNewDeviceLoginEmail(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-indigo-500"
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Notification Preferences"}
        </button>

        {saved && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Preferences saved!
          </span>
        )}
      </div>
    </form>
  );
}
