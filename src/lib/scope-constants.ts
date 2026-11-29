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

export interface AvailableClaimOption {
  key: string;
  dataType: "string" | "string[]" | "boolean" | "number" | "object";
  group:
    | "Standard OIDC"
    | "Profile & Identity"
    | "Linked Socials"
    | "Roles & Access"
    | "Badges & Verification"
    | "Tokens";
  description: string;
}

export const AVAILABLE_OIDC_CLAIMS: AvailableClaimOption[] = [
  // Standard OIDC
  { key: "sub", dataType: "string", group: "Standard OIDC", description: "Unique permanent SSE user ID." },
  { key: "iss", dataType: "string", group: "Standard OIDC", description: "Issuer URL (SSE Accounts origin)." },
  { key: "aud", dataType: "string", group: "Standard OIDC", description: "Target OAuth client ID audience." },
  { key: "exp", dataType: "number", group: "Standard OIDC", description: "Token expiration Unix timestamp." },
  { key: "iat", dataType: "number", group: "Standard OIDC", description: "Token issued-at Unix timestamp." },

  // Profile & Identity
  { key: "name", dataType: "string", group: "Profile & Identity", description: "User display name." },
  { key: "username", dataType: "string", group: "Profile & Identity", description: "Unique public @username handle." },
  { key: "email", dataType: "string", group: "Profile & Identity", description: "Primary email address." },
  { key: "email_verified", dataType: "boolean", group: "Profile & Identity", description: "Whether the user's email is verified." },
  { key: "picture", dataType: "string", group: "Profile & Identity", description: "Profile avatar image URL." },
  { key: "banner_url", dataType: "string", group: "Profile & Identity", description: "Custom 17:6 profile banner URL." },
  { key: "accent_color", dataType: "string", group: "Profile & Identity", description: "Profile theme accent hex colour." },
  { key: "two_factor_enabled", dataType: "boolean", group: "Profile & Identity", description: "Whether 2FA (TOTP/Email OTP) is enabled." },

  // Linked Socials
  { key: "discord_id", dataType: "string", group: "Linked Socials", description: "Linked Discord numeric snowflake ID." },
  { key: "discord_username", dataType: "string", group: "Linked Socials", description: "Linked Discord handle." },
  { key: "github_id", dataType: "string", group: "Linked Socials", description: "Linked GitHub numeric account ID." },
  { key: "github_username", dataType: "string", group: "Linked Socials", description: "Linked GitHub username." },

  // Roles & Access
  { key: "sse_role", dataType: "string", group: "Roles & Access", description: "Highest primary SSE role slug (e.g. head, admin, member)." },
  { key: "sse_roles", dataType: "string[]", group: "Roles & Access", description: "Array of all assigned SSE role slugs." },
  { key: "sse_permissions", dataType: "string[]", group: "Roles & Access", description: "Array of resolved RBAC permission keys." },

  // Badges & Verification
  { key: "sse_badges", dataType: "string[]", group: "Badges & Verification", description: "Array of earned achievement badge slugs." },
  { key: "sse_verified", dataType: "boolean", group: "Badges & Verification", description: "Whether account holds official Verified tick." },
  { key: "sse_verification", dataType: "object", group: "Badges & Verification", description: "Full verification object (kind, label, verifiedAt)." },

  // Tokens
  { key: "refresh_token", dataType: "string", group: "Tokens", description: "Long-lived refresh token issued for offline_access." },
];

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export interface AvailableEndpointOption {
  method: HttpMethod;
  path: string;
  service:
    | "SSE Accounts"
    | "SSE RoleLogic"
    | "SSE Vault"
    | "SSE Tournament"
    | "SSE Nexus";
  description: string;
}

export const HTTP_METHODS: HttpMethod[] = ["GET", "POST", "PATCH", "PUT", "DELETE"];

export const AVAILABLE_API_ENDPOINTS: AvailableEndpointOption[] = [
  // SSE Accounts
  { method: "GET", path: "/api/auth/oauth2/userinfo", service: "SSE Accounts", description: "Fetch OIDC profile, roles, badges & linked social claims." },
  { method: "POST", path: "/api/auth/oauth2/token", service: "SSE Accounts", description: "Exchange authorization code or refresh_token for access token." },
  { method: "GET", path: "/api/sso/discord/guilds", service: "SSE Accounts", description: "Fetch user's linked Discord servers via central SSO bridge." },
  { method: "GET", path: "/api/apps", service: "SSE Accounts", description: "List official first-party SSE apps shown in App Launcher." },
  { method: "GET", path: "/api/scopes", service: "SSE Accounts", description: "List active OAuth scopes and metadata." },
  { method: "POST", path: "/api/email", service: "SSE Accounts", description: "Send branded app emails using Client ID & Secret." },

  // SSE RoleLogic
  { method: "GET", path: "/api/guilds", service: "SSE RoleLogic", description: "List manageable Discord servers and RoleLogic installation state." },
  { method: "GET", path: "/api/guilds/[guildId]/overview", service: "SSE RoleLogic", description: "Load server Role Orbit, rules, autoroles, panels & audit." },
  { method: "POST", path: "/api/guilds/[guildId]/logics", service: "SSE RoleLogic", description: "Create a new AND/OR Conditional RoleLogic rule." },
  { method: "PATCH", path: "/api/guilds/[guildId]/logics", service: "SSE RoleLogic", description: "Edit, pause, or resume an existing RoleLogic rule." },
  { method: "DELETE", path: "/api/guilds/[guildId]/logics", service: "SSE RoleLogic", description: "Delete a RoleLogic rule and queue reconciliation." },
  { method: "PUT", path: "/api/guilds/[guildId]/autorole", service: "SSE RoleLogic", description: "Enable, pause, or update new-member Autorole settings." },
  { method: "POST", path: "/api/guilds/[guildId]/panels", service: "SSE RoleLogic", description: "Create and publish a Reaction Role panel to Discord." },
  { method: "PATCH", path: "/api/guilds/[guildId]/panels", service: "SSE RoleLogic", description: "Edit or duplicate an existing Reaction Role panel." },
  { method: "DELETE", path: "/api/guilds/[guildId]/panels", service: "SSE RoleLogic", description: "Delete a Reaction Role panel and clean up Discord message." },
  { method: "GET", path: "/api/guilds/[guildId]/sync", service: "SSE RoleLogic", description: "Inspect recent web-to-bot sync job statuses." },
  { method: "POST", path: "/api/guilds/[guildId]/sync", service: "SSE RoleLogic", description: "Trigger immediate server-wide member role reconciliation." },

  // SSE Vault
  { method: "GET", path: "/api/vault", service: "SSE Vault", description: "Read decrypted vault items for unlocked session." },
  { method: "POST", path: "/api/vault", service: "SSE Vault", description: "Add a new encrypted login, note, or payment card." },
  { method: "POST", path: "/api/vault/pin", service: "SSE Vault", description: "Verify, change, or reset the 6-digit Vault PIN." },
  { method: "GET", path: "/api/vault/export", service: "SSE Vault", description: "Export encrypted or JSON/CSV vault backup." },

  // SSE Nexus & Tournament
  { method: "GET", path: "/api/activations", service: "SSE Nexus", description: "Read bot activation keys and guild licenses." },
  { method: "POST", path: "/api/activations", service: "SSE Nexus", description: "Submit or approve a server bot activation request." },
  { method: "GET", path: "/api/tournaments", service: "SSE Tournament", description: "List active tournaments, brackets, and match weeks." },
  { method: "POST", path: "/api/tournaments", service: "SSE Tournament", description: "Create or update tournaments and post Discord announcements." },
];
