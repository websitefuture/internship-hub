import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { GMAIL_SCOPE } from "@/lib/flags";

declare module "next-auth" {
  interface Session {
    // When this browser's permission to send from Gmail runs out (ms), if it was given.
    gmailUntil?: number;
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  callbacks: {
    // Only a sign-in that asked to send email (the "Connect Gmail" button) carries this. Google's
    // one-hour token goes into the encrypted, httpOnly session cookie: it is never stored in the
    // database and never reaches the page's own JavaScript, which only learns when it expires.
    jwt({ token, account }) {
      if (account?.scope?.includes(GMAIL_SCOPE) && account.access_token) token.gmail = { token: account.access_token, until: (account.expires_at ?? 0) * 1000 };
      return token;
    },
    session({ session, token }) {
      const g = token.gmail as { until: number } | undefined;
      if (g && g.until > Date.now()) session.gmailUntil = g.until;
      return session;
    },
  },
  // Auth.js only trusts the request's Host header on its own when it sees VERCEL (or
  // CF_PAGES, AUTH_URL, AUTH_TRUST_HOST) in the environment. Off Vercel, production
  // sign-in fails with UntrustedHost. Netlify sets the host itself, so trusting it is
  // safe, and doing it here means it cannot be forgotten in the dashboard.
  trustHost: true,
  // Sign-in was failing silently: Google authenticated the student, sent them back, and the
  // app simply carried on as though nothing had happened. Auth.js swallows the reason by
  // default, so there was nothing in the logs to read. These hand the real cause to Vercel's
  // runtime log, where it can be looked up instead of inferred from the outside.
  logger: {
    error(error) {
      console.error("[auth:error]", error.name, error.message, error.cause ?? "");
    },
    warn(code) {
      console.warn("[auth:warn]", code);
    },
  },
});
