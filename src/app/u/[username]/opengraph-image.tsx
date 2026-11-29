import { ImageResponse } from "next/og";
import {
  getPublicProfileByUsername,
  normalizeLookupUsername,
} from "@/lib/public-profile";
import { BANNER_PRESETS } from "@/lib/account-features";
import { SITE_SETTINGS } from "@/lib/site-settings";

export const runtime = "nodejs";
export const alt = "SSE Accounts Profile Card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphProfileImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const clean = normalizeLookupUsername(username);
  const res = await getPublicProfileByUsername(clean, {
    viewerIsSignedIn: false,
  }).catch(() => ({ status: "not_found" as const }));

  if (res.status !== "ok") {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #070b14 0%, #0f172a 60%, #14532d 100%)",
            color: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "12px 26px",
              borderRadius: 18,
              background: "#16a34a",
              fontSize: 28,
              fontWeight: 800,
              marginBottom: 24,
            }}
          >
            {SITE_SETTINGS.siteName}
          </div>
          <div style={{ fontSize: 48, fontWeight: 800 }}>
            @{clean || "profile"}
          </div>
          <div style={{ fontSize: 24, color: "#94a3b8", marginTop: 12 }}>
            Unified SSE World Identity
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const p = res.profile;
  const preset =
    BANNER_PRESETS.find((b) => b.id === p.appearance?.bannerPreset) ||
    BANNER_PRESETS[0];
  const accent = p.appearance?.accentColor || "#22c55e";
  const topBadges = p.badges.slice(0, 4);
  const topRole = p.roleDetails[0];
  const initials = p.name.slice(0, 2).toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#070b14",
          color: "#ffffff",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Banner Strip */}
        <div
          style={{
            width: "100%",
            height: 215,
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            padding: "32px 48px",
            background: `linear-gradient(135deg, ${preset.ogFrom} 0%, ${preset.ogVia} 55%, ${preset.ogTo} 100%)`,
            borderBottom: `3px solid ${accent}`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "rgba(7, 11, 20, 0.72)",
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.16)",
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            <span style={{ color: accent }}>{SITE_SETTINGS.shortName}</span>
            <span>{SITE_SETTINGS.siteName}</span>
          </div>

          {topRole && (
            <div
              style={{
                display: "flex",
                padding: "10px 22px",
                borderRadius: 999,
                background: "rgba(7, 11, 20, 0.78)",
                border: `2px solid ${topRole.color}`,
                color: topRole.color,
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              {topRole.name}
            </div>
          )}
        </div>

        {/* Profile Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "0 56px 42px",
            flex: 1,
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", gap: 28, marginTop: -72 }}>
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.image}
                alt={p.name}
                width={156}
                height={156}
                style={{
                  borderRadius: 32,
                  border: `6px solid #070b14`,
                  boxShadow: `0 0 0 3px ${accent}`,
                  objectFit: "cover",
                  background: "#0f172a",
                }}
              />
            ) : (
              <div
                style={{
                  width: 156,
                  height: 156,
                  borderRadius: 32,
                  border: "6px solid #070b14",
                  background: accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 56,
                  fontWeight: 900,
                  color: "#ffffff",
                }}
              >
                {initials}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", paddingBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: 48, fontWeight: 900, letterSpacing: -1 }}>
                  {p.name.slice(0, 26)}
                </span>
                {p.verification?.isVerified && (
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 999,
                      background: "#1D9BF0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 22,
                      fontWeight: 900,
                    }}
                  >
                    ✓
                  </div>
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  fontSize: 24,
                  color: accent,
                  fontWeight: 700,
                  marginTop: 4,
                }}
              >
                <span>@{p.username}</span>
                {p.twoFactorEnabled && (
                  <span style={{ color: "#34d399", fontSize: 20 }}>
                    • 2FA Protected
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            style={{
              fontSize: 24,
              color: "#cbd5e1",
              lineHeight: 1.4,
              marginTop: 18,
              maxHeight: 74,
              overflow: "hidden",
            }}
          >
            {(p.bio || `Official ${SITE_SETTINGS.brandPrefix} member profile with ${p.badges.length} unlocked achievement badge(s).`).slice(0, 130)}
          </div>

          {/* Bottom Badges & Footer Row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 22,
              paddingTop: 20,
              borderTop: "1px solid #1e293b",
            }}
          >
            <div style={{ display: "flex", gap: 12 }}>
              {topBadges.length > 0 ? (
                topBadges.map((b) => (
                  <div
                    key={b.slug}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 16px",
                      borderRadius: 999,
                      background: "#0f172a",
                      border: `1.5px solid ${b.color}`,
                      fontSize: 18,
                      fontWeight: 700,
                      color: "#f8fafc",
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: b.color,
                      }}
                    />
                    <span>{b.name}</span>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: 18, color: "#64748b" }}>
                  {SITE_SETTINGS.tagline}
                </div>
              )}
            </div>

            <div style={{ fontSize: 20, color: "#64748b", fontWeight: 600 }}>
              /u/{p.username}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
