import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertOwner(supabase: { from: (t: "team_members") => any }, userId: string) {
  const { data } = await supabase.from("team_members").select("member_id").eq("member_id", userId).maybeSingle();
  if (data) throw new Error("Funcionários não podem gerenciar a equipe.");
}

export const addTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().trim().email().max(255),
    password: z.string().min(6).max(72),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: owner } = await supabaseAdmin.from("profiles").select("company").eq("id", context.userId).single();
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      user_metadata: { full_name: data.name, company: owner?.company ?? "" },
    });
    if (error || !created.user) {
      return { ok: false as const, error: error?.message.includes("already") ? "Esse e-mail já tem cadastro." : "Não foi possível criar o acesso." };
    }
    const id = created.user.id;
    const { error: linkErr } = await supabaseAdmin.from("team_members").insert({ member_id: id, owner_id: context.userId });
    if (linkErr) {
      await supabaseAdmin.auth.admin.deleteUser(id);
      return { ok: false as const, error: "Não foi possível criar o acesso." };
    }
    await supabaseAdmin.from("profiles").update({ status: "approved" }).eq("id", id);
    return { ok: true as const };
  });

export const removeTeamMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ memberId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: link } = await supabaseAdmin.from("team_members").select("member_id")
      .eq("member_id", data.memberId).eq("owner_id", context.userId).maybeSingle();
    if (!link) return { ok: false as const, error: "Funcionário não encontrado." };
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.memberId);
    return error ? { ok: false as const, error: "Não foi possível remover." } : { ok: true as const };
  });
