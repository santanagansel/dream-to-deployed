import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isPublic, sortPublic, type CentralCardItem } from "@/lib/central";

/** Itens publicados e dentro do prazo, lidos como visitante (a regra do banco repete o filtro). */
export const listCentralItems = createServerFn({ method: "GET" }).handler(async (): Promise<{ items: CentralCardItem[]; now: string; error: boolean }> => {
  const now = new Date();
  const url = process.env["SUPABASE_URL"] || import.meta.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] || import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return { items: [], now: now.toISOString(), error: true };
  const client = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const h = new Headers(init?.headers);
      if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
      h.set("apikey", key);
      return fetch(input, { ...init, headers: h });
    } },
  });
  const { data, error } = await client.from("central_items")
    .select("id,title,category,summary,city,state,deadline,source_name,source_url,featured,published_at,status")
    .eq("status", "publicado").order("published_at", { ascending: false }).order("id").limit(300);
  if (error) { console.error("[central] leitura pública falhou:", error.message); return { items: [], now: now.toISOString(), error: true }; }
  const items = sortPublic(data.filter((i) => isPublic(i, now))).map(({ status: _status, ...item }) => item);
  return { items, now: now.toISOString(), error: false };
});

/** Master gera a chave da IA; o texto da chave só existe nesta resposta (o banco guarda apenas o resumo). */
export const createCentralKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ label: z.string().trim().min(1).max(60) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: role } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "master").maybeSingle();
    if (!role) return { ok: false as const, error: "Somente o Master pode gerar chaves." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { newToken, sha256Hex } = await import("@/lib/central-api.server");
    const token = newToken();
    const { error } = await supabaseAdmin.from("central_api_keys").insert({ label: data.label, key_hash: await sha256Hex(token), key_prefix: token.slice(0, 15) });
    if (error) return { ok: false as const, error: "Não foi possível gerar a chave." };
    return { ok: true as const, token };
  });
