export type ScopeCategory = "oidc" | "identity" | "discord" | "apps";
export type ScopeSensitivity = "standard" | "sensitive";

export interface OAuthScopeDefinition {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: ScopeCategory;
  icon: string;
  color: string;
  sensitivity: ScopeSensitivity;
  claims: string[];
  endpoints: string[];
  usageExample: string;
  enabled: boolean;
  isSystem: boolean;
  sortOrder: number;
  usedByCount?: number;
  usedByApps?: Array<{ name: string; href: string | null }>;
  createdAt: string | null;
  updatedAt: string | null;
}

export const SCOPE_CATEGORY_META: Record<
  ScopeCategory,
  { label: string; color: string; description: string }
> = {
  oidc: {
    label: "Standard OIDC",
    color: "#6366f1",
    description: "Core OpenID Connect & OAuth 2.1 authentication scopes.",
  },
  identity: {
    label: "Identity & Profile",
    color: "#10b981",
    description: "User profile details, email, badges, and SSE roles.",
  },
  discord: {
    label: "Discord & Bots",
    color: "#3b82f6",
    description: "Linked Discord servers and SSE Bot Hub activations.",
  },
  apps: {
    label: "First-Party Apps",
    color: "#f59e0b",
    description: "Custom permissions for SSE Vault, Tournament, RoleLogic, and future apps.",
  },
};

export const SCOPE_ICON_OPTIONS = [
  "shield-check",
  "user",
  "mail",
  "refresh-cw",
  "server",
  "key-round",
  "tag",
  "globe",
  "lock",
  "bot",
  "trophy",
  "sparkles",
  "database",
  "code",
  "bell",
  "layers",
] as const;

export const SCOPE_COLOR_SWATCHES = [
  "#6366f1",
  "#10b981",
  "#3b82f6",
  "#06b6d4",
  "#8b5cf6",
  "#f59e0b",
  "#f97316",
  "#ec4899",
  "#f43f5e",
  "#22c55e",
];

export const SYSTEM_DEFAULT_SCOPES: Array<
  Omit<
    OAuthScopeDefinition,
    "id" | "usedByCount" | "usedByApps" | "createdAt" | "updatedAt"
  >
> = [
  {
    slug: "openid",
    title: "SSE Identity",
    description:
      "Verify your central SSE identity and issue an OpenID Connect ID token.",
    category: "oidc",
    icon: "shield-check",
    color: "#6366f1",
    sensitivity: "standard",
    claims: ["sub", "iss", "aud", "exp", "iat"],
    endpoints: ["GET /api/auth/oauth2/userinfo"],
    usageExample:
      "Required on every SSE OIDC login so the client app receives a verified user subject (sub) and can call /userinfo.",
    enabled: true,
    isSystem: true,
    sortOrder: 10,
  },
  {
    slug: "profile",
    title: "Profile, Avatar & Badges",
    description:
      "Read your display name, username, avatar, verified status, badges, and linked Discord / GitHub IDs.",
    category: "identity",
    icon: "user",
    color: "#10b981",
    sensitivity: "standard",
    claims: [
      "name",
      "username",
      "picture",
      "discord_id",
      "discord_username",
      "github_id",
      "github_username",
      "sse_badges",
      "sse_verified",
      "banner_url",
      "accent_color",
    ],
    endpoints: ["GET /api/auth/oauth2/userinfo"],
    usageExample:
      "Used by SSE Vault, SSE Tournament, SSE Nexus, and SSE RoleLogic to render your profile name, avatar, and linked handles.",
    enabled: true,
    isSystem: true,
    sortOrder: 20,
  },
  {
    slug: "email",
    title: "Email Address",
    description:
      "Read your primary SSE email address and email verification status.",
    category: "identity",
    icon: "mail",
    color: "#06b6d4",
    sensitivity: "standard",
    claims: ["email", "email_verified"],
    endpoints: ["GET /api/auth/oauth2/userinfo"],
    usageExample:
      "Used by SSE Vault for security alert delivery and PIN reset emails, and by dashboards to display your contact email.",
    enabled: true,
    isSystem: true,
    sortOrder: 30,
  },
  {
    slug: "offline_access",
    title: "Keep You Signed In",
    description:
      "Issue a refresh token so the app can renew your session without asking you to sign in repeatedly.",
    category: "oidc",
    icon: "refresh-cw",
    color: "#8b5cf6",
    sensitivity: "sensitive",
    claims: ["refresh_token"],
    endpoints: ["POST /api/auth/oauth2/token"],
    usageExample:
      "Recommended for long-lived web dashboards and mobile apps like SSE Vault APK so sessions stay active for 30 days.",
    enabled: true,
    isSystem: true,
    sortOrder: 40,
  },
  {
    slug: "sse:servers",
    title: "Linked Discord Servers",
    description:
      "Read the list of Discord servers you own or manage through your linked Discord account.",
    category: "discord",
    icon: "server",
    color: "#3b82f6",
    sensitivity: "sensitive",
    claims: ["discord_id", "discord_username"],
    endpoints: ["GET /api/sso/discord/guilds"],
    usageExample:
      "Used by SSE RoleLogic, SSE Tournament, and SSE Nexus to show only the Discord servers where you have Administrator or Manage Roles.",
    enabled: true,
    isSystem: true,
    sortOrder: 50,
  },
  {
    slug: "sse:activations",
    title: "SSE Bot Activations",
    description:
      "View and manage your SSE bot activation keys, guild bindings, and license status.",
    category: "discord",
    icon: "key-round",
    color: "#f59e0b",
    sensitivity: "sensitive",
    claims: ["sub", "discord_id"],
    endpoints: ["SSE Nexus Activation API"],
    usageExample:
      "Used by SSE Nexus to verify server bot activation requests and manage Single, Bundle, or Global bot keys.",
    enabled: true,
    isSystem: true,
    sortOrder: 60,
  },
  {
    slug: "sse:roles",
    title: "Roles & Permissions",
    description:
      "Read your assigned SSE Accounts roles (Head, Admin, Moderator, Developer, Member) and permission keys.",
    category: "identity",
    icon: "tag",
    color: "#ec4899",
    sensitivity: "standard",
    claims: ["sse_role", "sse_roles", "sse_permissions"],
    endpoints: ["GET /api/auth/oauth2/userinfo"],
    usageExample:
      "Used by first-party dashboards to unlock staff/admin panels automatically when you hold an SSE staff role.",
    enabled: true,
    isSystem: true,
    sortOrder: 70,
  },
];
