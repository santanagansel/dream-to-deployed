import { supabase } from "@/integrations/supabase/client";

/**
 * Ends the session and always lands on the login screen with a full reload,
 * so no cached screen or stale session of the previous account survives.
 */
export async function signOutToLogin() {
  try {
    const { error } = await supabase.auth.signOut();
    // The server may refuse (session already revoked, no network): still drop it on this device.
    if (error) await supabase.auth.signOut({ scope: "local" });
  } catch {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  } finally {
    window.location.replace("/login");
  }
}
