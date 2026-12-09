import type { Database } from "@/integrations/supabase/types";

export type AppLink = Database["public"]["Tables"]["app_links"]["Row"];

/** Validates the link the master pastes (Google Drive or any other https address). */
export function downloadLink(input: string) {
  const text = input.trim();
  if (!text) throw new Error("Cole o link do aplicativo.");
  let url: URL;
  try { url = new URL(text); } catch { throw new Error("Link inválido. Cole o endereço completo, começando com https://"); }
  if (url.protocol !== "https:") throw new Error("O link precisa começar com https://");
  return url.toString();
}
