import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { invoiceDeliveries } from "@/lib/school-portal";

/** Owner (tenant) of the caller: a team member acts for their owner. School accounts own nothing. */
async function tenantOf(userId: string, schoolId?: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: master } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "master").maybeSingle();
  if (master && schoolId) {
    const { data: sc } = await supabaseAdmin.from("schools").select("user_id").eq("id", schoolId).maybeSingle();
    if (sc) return { admin: supabaseAdmin, owner: sc.user_id as string };
  }
  const { data: school } = await supabaseAdmin.from("school_accounts").select("user_id").eq("user_id", userId).maybeSingle();
  if (school) throw new Error("Acesso não permitido.");
  const { data: link } = await supabaseAdmin.from("team_members").select("owner_id").eq("member_id", userId).maybeSingle();
  return { admin: supabaseAdmin, owner: link?.owner_id ?? userId };
}

async function ownedSchool(admin: Awaited<ReturnType<typeof tenantOf>>["admin"], owner: string, schoolId: string) {
  const { data } = await admin.from("schools").select("id,name").eq("id", schoolId).eq("user_id", owner).maybeSingle();
  if (!data) throw new Error("Escola não encontrada.");
  return data;
}

export const createSchoolAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    schoolId: z.string().uuid(),
    email: z.string().trim().toLowerCase().email().max(255),
    password: z.string().min(6).max(72),
  }).parse(d))
  .handler(async ({ data, context }) => {
   try {
    const { admin, owner } = await tenantOf(context.userId, data.schoolId);
    const school = await ownedSchool(admin, owner, data.schoolId);
    const { data: existing } = await admin.from("school_accounts").select("user_id").eq("school_id", school.id).maybeSingle();
    if (existing) return { ok: false as const, error: "Essa escola já tem acesso ao portal." };
    const { data: created, error } = await admin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      user_metadata: { full_name: school.name, company: school.name },
    });
    if (error || !created.user) {
      console.error("[portal] createUser", error);
      const m = error?.message ?? "";
      return { ok: false as const, error: m.includes("already") ? "Esse e-mail já tem cadastro." : /weak|pwned/i.test(m) ? "Senha muito comum. Escolha outra mais forte." : "Não foi possível criar o acesso: " + m };
    }
    const id = created.user.id;
    const { error: linkErr } = await admin.from("school_accounts").insert({ user_id: id, school_id: school.id, owner_id: owner, email: data.email });
    if (linkErr) {
      console.error("[portal] link", linkErr);
      await admin.auth.admin.deleteUser(id);
      return { ok: false as const, error: "Não foi possível vincular o acesso: " + linkErr.message };
    }
    await admin.from("profiles").update({ status: "approved" }).eq("id", id);
    return { ok: true as const };
   } catch (e) {
    console.error("[portal] createSchoolAccess", e);
    return { ok: false as const, error: e instanceof Error ? e.message : "Erro inesperado." };
   }
  });

export const resetSchoolPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ schoolId: z.string().uuid(), password: z.string().min(6).max(72) }).parse(d))
  .handler(async ({ data, context }) => {
    const { admin, owner } = await tenantOf(context.userId, data.schoolId);
    const { data: acc } = await admin.from("school_accounts").select("user_id").eq("school_id", data.schoolId).eq("owner_id", owner).maybeSingle();
    if (!acc) return { ok: false as const, error: "Acesso não encontrado." };
    const { error } = await admin.auth.admin.updateUserById(acc.user_id, { password: data.password });
    return error ? { ok: false as const, error: "Não foi possível trocar a senha." } : { ok: true as const };
  });

export const removeSchoolAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ schoolId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { admin, owner } = await tenantOf(context.userId, data.schoolId);
    const { data: acc } = await admin.from("school_accounts").select("user_id").eq("school_id", data.schoolId).eq("owner_id", owner).maybeSingle();
    if (!acc) return { ok: false as const, error: "Acesso não encontrado." };
    const { error } = await admin.auth.admin.deleteUser(acc.user_id);
    return error ? { ok: false as const, error: "Não foi possível remover." } : { ok: true as const };
  });

const num = (v: unknown) => Number(v ?? 0);

/** Everything a school may see: its own deliveries, invoices and contract balance. Never costs or other schools. */
export const getSchoolPortal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const { data: acc } = await admin.from("school_accounts").select("school_id,owner_id").eq("user_id", context.userId).maybeSingle();
    if (!acc) return { ok: false as const, error: "Este login não é de uma escola." };
    const sid = acc.school_id, owner = acc.owner_id;
    const [school, brand, deliveries, invoices, contract] = await Promise.all([
      admin.from("schools").select("name,cnpj,address,city").eq("id", sid).eq("user_id", owner).single(),
      admin.from("brand_settings").select("company_name,slogan,cnpj,company_email,phone,courier_phone,courier_email,address,city,logo_path").eq("user_id", owner).maybeSingle(),
      admin.from("deliveries").select("id,order_number,delivery_date,total,delivery_items(product_id,product_name,quantity,unit_price,unit,invoice_id)")
        .eq("school_id", sid).eq("user_id", owner).order("delivery_date", { ascending: false }).order("order_number", { ascending: false }),
      admin.from("invoices").select("id,invoice_number,issue_date,period_start,period_end,total,status,paid_at,fiscal_note_number")
        .eq("school_id", sid).eq("user_id", owner).order("invoice_number", { ascending: false }),
      admin.from("school_products").select("product_id,contracted_qty,price,products(name,unit)").eq("school_id", sid).eq("user_id", owner),
    ]);
    if (school.error || !school.data) return { ok: false as const, error: "Escola não encontrada." };
    if (deliveries.error || invoices.error || contract.error) return { ok: false as const, error: "Não foi possível carregar os dados da escola. Tente novamente." };
    let logo: string | null = null;
    if (brand.data?.logo_path) {
      const { data: blob } = await admin.storage.from("logos").download(brand.data.logo_path);
      if (blob) logo = `data:${blob.type || "image/png"};base64,${Buffer.from(await blob.arrayBuffer()).toString("base64")}`;
    }
    const dels = (deliveries.data ?? []).map((d) => ({
      id: d.id, order_number: num(d.order_number), date: d.delivery_date, total: num(d.total),
      items: (d.delivery_items ?? []).map((i) => ({ product_id: i.product_id, product_name: i.product_name, quantity: num(i.quantity), unit_price: num(i.unit_price), unit: i.unit, invoice_id: i.invoice_id })),
    }));
    const items = dels.flatMap((d) => d.items);
    const delivered: Record<string, number> = {};
    for (const i of items) if (i.product_id) delivered[i.product_id] = (delivered[i.product_id] ?? 0) + i.quantity;
    const b = brand.data;
    return {
      ok: true as const,
      school: school.data,
      brand: {
        company_name: b?.company_name ?? "", slogan: b?.slogan ?? "", cnpj: b?.cnpj ?? "", company_email: b?.company_email ?? "", phone: b?.phone ?? "",
        courier_phone: b?.courier_phone ?? "", courier_email: b?.courier_email ?? "", address: b?.address ?? "", city: b?.city ?? "", whatsapp_enabled: false, logo_path: null,
      },
      logo,
      deliveries: dels.map((d) => ({ ...d, items: d.items.map(({ product_id: _p, invoice_id: _i, ...rest }) => rest) })),
      invoices: (invoices.data ?? []).map((v) => ({
        id: v.id, number: num(v.invoice_number), issue_date: v.issue_date, period_start: v.period_start, period_end: v.period_end,
        total: num(v.total), status: v.status, paid_at: v.paid_at, fiscal_note_number: v.fiscal_note_number,
        deliveries: invoiceDeliveries(dels, v.id).map((d) => ({ id: d.id, order_number: d.order_number, date: d.date, total: d.total,
          items: d.items.map(({ product_id: _p, invoice_id: _i, ...rest }) => rest) })),
        items: items.filter((i) => i.invoice_id === v.id).map(({ product_name, quantity, unit_price, unit }) => ({ product_name, quantity, unit_price, unit })),
      })),
      contract: (contract.data ?? []).map((c) => {
        const p = c.products as { name: string; unit: string } | null;
        const done = Math.round((delivered[c.product_id] ?? 0) * 1000) / 1000;
        return { product_name: p?.name ?? "", unit: p?.unit ?? "", contracted: num(c.contracted_qty), delivered: done, remaining: Math.round((num(c.contracted_qty) - done) * 1000) / 1000 };
      }).sort((a, b) => a.product_name.localeCompare(b.product_name)),
    };
  });
