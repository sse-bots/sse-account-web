"use client";

import { createAuthClient } from "better-auth/react";
import {
  deviceAuthorizationClient,
  emailOTPClient,
  lastLoginMethodClient,
  multiSessionClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { passkeyClient } from "@better-auth/passkey/client";

export const authClient = createAuthClient({
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
          /\/+$/,
          ""
        ),
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    oauthProviderClient(),
    twoFactorClient(),
    emailOTPClient(),
    passkeyClient(),
    multiSessionClient(),
    lastLoginMethodClient(),
    deviceAuthorizationClient(),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
