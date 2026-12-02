import { useEffect, useState } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useBrand } from "@/hooks/use-brand";
import { deliveryMessage, waLink } from "@/lib/whatsapp";
import { ComprovanteModal, type Receipt } from "@/components/comprovante";

type Item = { product_name: string; quantity: number; unit_price: number; subtotal: number };
type D = { id: string; order_number: number | null; delivery_date: string; school_name: string; total: number; schools: { whatsapp: string; cnpj: string; city: string } | null; delivery_items: Item[] };
const brl = (n: number) => `R$ ${Number(n).toFixed(2).replace(".", ",")}`;
const br = (d: string) => d.split("-").reverse().join("/");

export function Historico() {
  const [rows, setRows] = useState<D[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const { brand, logoUrl } = useBrand();
  const [view, setView] = useState<{ r: Receipt; wa: string | null } | null>(null);
  useEffect(() => {
    void supabase.from("deliveries")
      .select("id,order_number,delivery_date,school_name,total,schools(whatsapp,cnpj,city),delivery_items(product_name,quantity,unit_price,subtotal)")
      .order("delivery_date", { ascending: false }).order("created_at", { ascending: false })
      .then(({ data }) => setRows((data ?? []) as unknown as D[]));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-heading">Histórico de Entregas</h1>
      {rows === null ? <p className="text-muted-foreground">Carregando…</p>
        : rows.length === 0 ? <p className="rounded-3xl border bg-card p-6 text-muted-foreground">Nenhuma entrega salva ainda.</p>
        : rows.map((d) => {
          const items = d.delivery_items.map((i) => ({ product_name: i.product_name, quantity: Number(i.quantity), unit_price: Number(i.unit_price) }));
          const link = waLink(d.schools?.whatsapp ?? "", deliveryMessage({ company: brand.company_name, slogan: brand.slogan, cnpj: brand.cnpj,
            order: d.order_number, school: d.school_name, date: d.delivery_date, items }));
          const r: Receipt = { order_number: d.order_number, date: d.delivery_date, school: d.school_name,
            school_cnpj: d.schools?.cnpj ?? "", school_city: d.schools?.city ?? "", items };
          return (
            <div key={d.id} className="rounded-2xl border bg-card">
              <button type="button" className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-4 text-left"
                onClick={() => setOpen(open === d.id ? null : d.id)}>
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">{d.school_name}</p>
                  <p className="text-sm text-muted-foreground">{br(d.delivery_date)} · {d.delivery_items.length} itens</p>
                </div>
                <span className="flex shrink-0 items-center gap-2 font-bold text-primary">{brl(d.total)}
                  <ChevronDown className={`size-5 transition ${open === d.id ? "rotate-180" : ""}`} /></span>
              </button>
              {open === d.id && (
                <div className="space-y-2 border-t p-4 text-sm">
                  {d.delivery_items.map((i, n) => (
                    <p key={n}><b>{i.product_name}</b> — {Number(i.quantity).toString().replace(".", ",")} x {brl(i.unit_price)} = {brl(i.subtotal)}</p>
                  ))}
                  <button type="button" onClick={() => setView({ r, wa: link })}
                    className="mr-2 mt-2 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">Ver comprovante</button>
                  {link && <a href={link} target="_blank" rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 font-bold text-white">
                    <MessageCircle className="size-4" /> Reenviar no WhatsApp</a>}
                </div>
              )}
            </div>
          );
        })}
      {view && <ComprovanteModal r={view.r} brand={brand} logoUrl={logoUrl} waUrl={view.wa} onClose={() => setView(null)} />}
    </div>
  );
}
