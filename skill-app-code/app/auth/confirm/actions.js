"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redeemLoginLink } from "@/lib/loginLinks";
import { safeNext } from "@/lib/safeNext";

// Spends the one-time link (see page.js), sets the session cookie, then
// forwards on. Handles three link styles:
//   - t                   our own 7 day link (lib/loginLinks.js; GHL
//     welcome emails and coach invites). Spent here, then swapped for a
//     fresh Supabase token, so it ends on the set-password screen.
//   - token_hash + type   verified with verifyOtp (works cross device;
//     older welcome emails and invites, a custom email template)
//   - code                exchanged for a session (the default Supabase
//     template with the PKCE flow, e.g. Forgot password)
export async function confirmLink(formData) {
  const loginToken = String(formData.get("t") || "");
  let tokenHash = String(formData.get("token_hash") || "");
  let type = String(formData.get("type") || "");
  const code = String(formData.get("code") || "");
  const next = safeNext(formData.get("next"));

  const supabase = await createClient();

  if (loginToken) {
    tokenHash = await freshTokenFor(loginToken);
    type = tokenHash ? "recovery" : "";
    if (!tokenHash) redirect("/login?error=expired");
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    // A recovery link (sign-up welcome emails, coach invites, Forgot
    // password) is only ever for choosing a password, so it always lands
    // on that screen, whatever its next says: email tools can mangle the
    // end of a link (GHL dropped it), which skipped the step.
    if (!error) redirect(type === "recovery" ? "/auth/set-password" : next);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
  }

  redirect("/login?error=expired");
}

// Spends a 7 day link and makes a Supabase sign-in token for its account
// (a recovery token, so the person goes on to choose a password).
// Returns the token hash, or "" when the link is used, expired or unknown.
async function freshTokenFor(loginToken) {
  const admin = createAdminClient();
  const userId = await redeemLoginLink(admin, loginToken);
  if (!userId) return "";
  const { data: found } = await admin.auth.admin.getUserById(userId);
  const email = found?.user?.email;
  if (!email) return "";
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error) console.error("confirmLink generateLink failed:", error.message);
  return data?.properties?.hashed_token ?? "";
}
