import type { ColorMode } from "./theme-config";

export const SITE_SETTINGS = {
  siteName: "SSE Accounts",
  shortName: "SSE",
  brandPrefix: "SSE",
  organizationName: "SSE World",
  tagline: "Central Identity & 2-Step Vault",
  description:
    "Create one unified SSE profile with Passkeys, Two-Step Verification (TOTP & Email OTP), Global Gaming IDs, GitHub/Discord-style badges, and single sign-on across every SSE website.",
  supportEmail: "support@sse-world.local",
  legalLastUpdated: "November 29, 2026",

  links: {
    supportServerInvite: process.env.NEXT_PUBLIC_SUPPORT_SERVER_INVITE || "",
    nexusAppUrl:
      process.env.NEXT_PUBLIC_NEXUS_URL || "https://sse-nexus.vercel.app",
    tournamentAppUrl:
      process.env.NEXT_PUBLIC_TOURNAMENT_URL || "https://sse-tournament.vercel.app",
    vaultAppUrl:
      process.env.NEXT_PUBLIC_VAULT_URL || "https://sse-vault-amber.vercel.app",
    githubOrgUrl: "https://github.com/sse-bots",
  },

  features: {
    enableEmailPassword: true,
    enablePublicSignUp: true,
    enableDiscordOAuth: true,
    enableGitHubOAuth: true,
    enableTwoFactor: true,
    enableEmailOtpSignIn: true,
    enablePasskeys: true,
    enableMultiSession: true,
    enableDeviceAuth: true,
    enablePersonalApiKeys: true,
    enableGamingIds: true,
    enableScheduledDeletion: true,
    enableBadges: true,
    requireEmailVerification: false,
    networkTimeoutMs: 18_000,
  },

  defaultTheme: {
    preset: "default",
    primary: "green",
    neutral: "slate",
    font: "public-sans",
    radius: "0.5rem",
    mode: "dark" as ColorMode,
  },

  oauth: {
    envPrefix: "SSE",
    defaultScopes: [
      "openid",
      "profile",
      "email",
      "offline_access",
      "sse:servers",
      "sse:activations",
      "sse:roles",
      "sse:gaming",
    ] as string[],
    scopeLabels: {
      openid: "Verify your central SSE identity",
      profile:
        "Read your display name, username, avatar, badges, and linked Discord / GitHub IDs",
      email: "Read your primary email address",
      offline_access: "Keep you signed in across sessions (refresh tokens)",
      "sse:servers": "Read your Discord servers via linked Discord account",
      "sse:activations": "View your SSE bot activation status",
      "sse:roles": "Read your assigned SSE roles and permissions",
      "sse:gaming":
        "Auto-fill your saved Free Fire UID, Mech Arena ID, and Minecraft IGN",
    } as Record<string, string>,
  },

  ecosystemApps: [
    {
      id: "nexus",
      name: "SSE Nexus",
      description:
        "Manage Discord server bot activations, Single/Bundle/Global keys, and live status.",
      href: process.env.NEXT_PUBLIC_NEXUS_URL || "https://sse-nexus.vercel.app",
      badge: "Bot Hub",
      accent: "#22c55e",
    },
    {
      id: "tournament",
      name: "SSE Tournament",
      description:
        "Host Mech Arena, Free Fire, and Minecraft tournaments with brackets and live leaderboards.",
      href:
        process.env.NEXT_PUBLIC_TOURNAMENT_URL ||
        "https://sse-tournament.vercel.app",
      badge: "Tournaments",
      accent: "#f97316",
    },
    {
      id: "vault",
      name: "SSE Vault",
      description:
        "Encrypted password vault, TOTP authenticator, security keys, and mobile autofill.",
      href:
        process.env.NEXT_PUBLIC_VAULT_URL ||
        "https://sse-vault-amber.vercel.app",
      badge: "Vault",
      accent: "#6366f1",
    },
  ],
};

export type SiteSettings = typeof SITE_SETTINGS;
