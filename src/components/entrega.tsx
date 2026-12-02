import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { todayISO } from "@/lib/access";
import { useBrand } from "@/hooks/use-brand";
import { deliveryMessage, waLink } from "@/lib/whatsapp";
import { ComprovanteModal, type Receipt } from "@/components/comprovante";

type G = { id: string; name: string };
type S = G & { group_id: string | null; whatsapp?: string; cnpj?: string; city?: string };
type P = S & { sale_price: number; cost_price: number; unit: string };
type Item = { product_id: string; product_name: string; quantity: number; unit_price: number; unit: string };
const brl = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;
const sel = "h-12 w-full rounded-xl border bg-background px-3";

export function NovaEntrega() {
  const [groups, setGroups] = useState<G[]>([]);
  const [schools, setSchools] = useState<S[]>([]);
  const [products, setProducts] = useState<P[]>([]);
  const [date, setDate] = useState(todayISO());
  const [groupId, setGroupId] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [saving, setSaving] = useState(false);
  const { brand, logoUrl } = useBrand();
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    void Promise.all([
      supabase.from("groups").select("id,name").order("name"),
      supabase.from("schools").select("id,name,group_id,whatsapp,cnpj,city").order("name"),
      supabase.from("products").select("id,name,group_id,sale_price,cost_price,unit").order("name"),
    ]).then(([g, s, p]) => { setGroups(g.data ?? []); setSchools(s.data ?? []); setProducts(p.data ?? []); });
  }, []);

  const fSchools = schools.filter((s) => !groupId || s.group_id === groupId);
  const fProducts = products.filter((p) => !groupId || !p.group_id || p.group_id === groupId);
  const total = useMemo(() => items.reduce((a, i) => a + i.quantity * i.unit_price, 0), [items]);

  function add() {
    const p = products.find((x) => x.id === productId);
    const q = Number(qty.replace(",", "."));
    if (!p) { toast.error("Escolha o produto."); return; }
    if (!(q > 0)) { toast.error("Informe a quantidade."); return; }
    setItems([...items, { product_id: p.id, product_name: p.name, quantity: q, unit_price: Number(p.sale_price), unit: p.unit || "KG" }]);
    setQty(""); setProductId("");
  }

  async function save() {
    const school = schools.find((s) => s.id === schoolId);
    if (!school) { toast.error("Escolha a escola."); return; }
    if (!items.length) { toast.error("Adicione ao menos um produto."); return; }
    setSaving(true);
    const { data: d, error } = await supabase.from("deliveries")
      .insert({ delivery_date: date, group_id: groupId || null, school_id: school.id, school_name: school.name, total })
      .select("id,order_number").single();
    if (error || !d) { setSaving(false); toast.error("Não foi possível salvar."); return; }
    const { error: e2 } = await supabase.from("delivery_items").insert(
      items.map((i) => ({ ...i, delivery_id: d.id, subtotal: i.quantity * i.unit_price })));
    setSaving(false);
    if (e2) { toast.error("Não foi possível salvar os itens."); return; }
    toast.success("Entrega salva no Histórico.");
    const link = brand.whatsapp_enabled
      ? waLink(school.whatsapp ?? "", deliveryMessage({ company: brand.company_name, slogan: brand.slogan, cnpj: brand.cnpj, order: d.order_number, school: school.name, date, items })) : null;
    if (brand.whatsapp_enabled && !link) toast.error("Esta escola não tem WhatsApp cadastrado.");
    setWaUrl(link);
    setReceipt({ order_number: d.order_number, date, school: school.name, school_cnpj: school.cnpj ?? "", school_city: school.city ?? "", items });
    setItems([]);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-heading print:hidden">Nova Entrega</h1>
      <section className="grid gap-3 rounded-3xl border bg-card p-5 print:hidden">
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Data
          <Input type="date" className="h-12 rounded-xl" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Grupo
          <select className={sel} value={groupId} onChange={(e) => { setGroupId(e.target.value); setSchoolId(""); }}>
            <option value="">Todos</option>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select></label>
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Escola
          <select className={sel} value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
            <option value="">Selecione</option>{fSchools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></label>
      </section>
      <section className="grid gap-3 rounded-3xl border bg-card p-5 print:hidden">
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Produto
          <select className={sel} value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">Selecione</option>
            {fProducts.map((p) => <option key={p.id} value={p.id}>{p.name} - Custo {brl(Number(p.cost_price))} / Venda {brl(Number(p.sale_price))}</option>)}
          </select></label>
        <label className="grid gap-1 text-sm font-semibold text-muted-foreground">Quantidade
          <Input className="h-12 rounded-xl" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        <Button className="h-12 rounded-xl text-base font-bold" onClick={add}>Adicionar</Button>
      </section>
      {items.map((i, n) => (
        <div key={n} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border bg-card p-4">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{i.product_name}</p>
            <p className="text-sm text-muted-foreground">{i.quantity.toFixed(3).replace(".", ",")} {i.unit} x {brl(i.unit_price)} = {brl(i.quantity * i.unit_price)}</p>
          </div>
          <button type="button" aria-label="Remover" className="rounded-xl bg-destructive/10 p-3 print:hidden"
            onClick={() => setItems(items.filter((_, k) => k !== n))}><X className="size-5 text-destructive" /></button>
        </div>
      ))}
      <p className="text-xl">TOTAL <span className="font-bold">{brl(total)}</span></p>
      {receipt && <ComprovanteModal r={receipt} brand={brand} logoUrl={logoUrl} waUrl={waUrl} autoPrint
        onClose={() => { setReceipt(null); setWaUrl(null); }} />}
      <Button disabled={saving} className="h-14 w-full rounded-2xl text-lg font-bold uppercase print:hidden" onClick={() => void save()}>
        Salvar e imprimir
      </Button>
    </div>
  );
}
