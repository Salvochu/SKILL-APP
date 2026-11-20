import "server-only";
import { createHash, randomBytes } from "node:crypto";

// Login links that last 7 days (migration 0052).
//
// Supabase's own sign-in tokens die after 24 hours at most, and the
// challenge gives people 48 hours to get ready, so the welcome email's
// link was often dead by the time they opened it. These links carry our
// own random token instead. Only its hash is stored. It is spent once,
// when the person taps Continue on /auth/confirm, and only then does the
// server make a fresh Supabase token and sign them in with it.

const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

// Returns the link to send, e.g. https://app.../auth/confirm?t=...
// Throws if the token can't be stored, so callers can fall back to a
// plain 24 hour Supabase link.
export async function createLoginLink(admin, userId, origin) {
  const token = randomBytes(32).toString("base64url");
  const { error } = await admin.from("login_links").insert({
    token_hash: hashToken(token),
    user_id: userId,
    expires_at: new Date(Date.now() + LIFETIME_MS).toISOString(),
  });
  if (error) throw new Error(error.message);
  return `${origin}/auth/confirm?t=${token}`;
}

// Spends a link and returns the account it belongs to, or null when it
// is unknown, already used or past its 7 days. The update only matches
// an unused row, so two taps at once can't both get in.
export async function redeemLoginLink(admin, token) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const now = new Date().toISOString();
  const { data, error } = await admin
    .from("login_links")
    .update({ used_at: now })
    .eq("token_hash", hashToken(token))
    .is("used_at", null)
    .gt("expires_at", now)
    .select("user_id")
    .maybeSingle();
  if (error) {
    console.error("redeemLoginLink failed:", error.message);
    return null;
  }
  return data?.user_id ?? null;
}
