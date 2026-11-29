# SSE Accounts v3.0 — Central Identity, Passkeys, 2FA & Ecosystem Hub (`sse-accounts-web`)

Standalone Next.js 15 + Better Auth (`1.7.26+`) + MongoDB central authentication portal for the entire SSE ecosystem (**SSE Nexus**, **SSE Tournament**, **SSE Vault**, and Discord/Telegram bots).

## What's New in v3.0
- **Passkeys (`@better-auth/passkey`):** Passwordless biometric / security-key sign-in on `/sign-in` and Passkey Manager in `/account/security`.
- **Multi-Account Switcher (`multiSession`):** Stay logged into up to 5 SSE accounts in the same browser and switch directly from the sidebar or mobile menu.
- **Breached Password Check (`haveIBeenPwned`) & Last Login Method (`lastLoginMethod`):** Blocks compromised passwords automatically and highlights the user's last-used sign-in method.
- **Optional Cloudflare Turnstile Captcha:** Activates automatically whenever `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` are configured.
- **New-Device Login Email Alerts:** Detects unseen devices on sign-in and sends a branded security alert via Resend / SMTP.
- **Device Code / QR Login (`/device`):** Better Auth `deviceAuthorization` approval flow for Android APKs, Discord/Telegram bots, and CLIs.
- **Scoped Personal API Keys (`/account/api-keys`):** SHA-256 hashed `sse_pat_` tokens with expiry and `/api/account/api-keys/verify`.
- **9-Dot Unified App Launcher:** Quick header launcher linking SSE Accounts, SSE Nexus, SSE Tournament, SSE Vault, and Device Login.
- **Global Gaming IDs (`sse:gaming` OAuth scope):** Free Fire UID, Mech Arena ID, Minecraft IGN, and custom Game ID exposed in OIDC claims and `/u/[username]`.
- **17:6 Profile Banners, Accent Colour, Per-Section Privacy & Dynamic Discord OG Cards:** Includes `src/app/u/[username]/opengraph-image.tsx` for rich Discord link embeds.
- **Notification Preferences Center (`/account/notifications`):** Per-category Email / Discord DM / Muted settings.
- **14-Day Scheduled Account Deletion:** Reversible grace period that auto-cancels if the user signs back in.
- **Admin Moderation & Safe Impersonation (`/admin/users`):** Ban/Unban with duration & reason, Force Sign Out All Devices, and HMAC-signed support impersonation with an exit banner.

## Deployment on Vercel
1. Copy `.env.example` variables into **Vercel → Project Settings → Environment Variables**.
2. Push to `main` (Vercel runs `npm install` to resolve `@better-auth/passkey` alongside `better-auth`).
3. Optional: Set `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to enable Turnstile captcha on `/sign-in` and `/sign-up`.
