import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const resetUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), password: z.string().min(6).max(72) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: role } = await context.supabase.from("user_roles").select("role")
      .eq("user_id", context.userId).eq("role", "master").maybeSingle();
    if (!role) return { ok: false as const, error: "Somente o Master pode redefinir senhas." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: link } = await supabaseAdmin.from("team_members").select("owner_id").eq("member_id", data.userId).maybeSingle();
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { password: data.password });
    if (error) return { ok: false as const, error: "Não foi possível redefinir a senha." };
    return { ok: true as const, member: !!link };
  });
