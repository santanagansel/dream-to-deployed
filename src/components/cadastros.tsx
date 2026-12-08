import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { KeyRound, Pencil, Trash2 } from "lucide-react";
import { PortalAcesso } from "@/components/portal-acesso";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Group = { id: string; name: string };
type Field = { k: string; l: string; type?: "money" | "group" | "category" };
type Table = "groups" | "product_categories" | "products" | "schools";

const cfg: Record<Table, { title: string; fields: Field[] }> = {
  groups: { title: "Grupos de escolas", fields: [{ k: "name", l: "Nome do grupo (Municipal, Estadual, Particular…)" }] },
  product_categories: { title: "Categorias de produtos", fields: [{ k: "name", l: "Nome da categoria (Frutas, Legumes…)" }] },
  products: {
    title: "Produtos",
    fields: [
      { k: "name", l: "Nome do produto" }, { k: "category_id", l: "Categoria", type: "category" }, { k: "unit", l: "Unidade (KG, UN, CX, MAÇO)" },
      { k: "cost_price", l: "Valor de custo", type: "money" }, { k: "sale_price", l: "Valor de venda", type: "money" },
    ],
  },
  schools: {
    title: "Escolas",
    fields: [
      { k: "name", l: "Nome da escola" }, { k: "group_id", l: "Grupo", type: "group" }, { k: "cnpj", l: "CNPJ" },
      { k: "address", l: "Endereço" }, { k: "city", l: "Cidade" }, { k: "whatsapp", l: "WhatsApp" },
    ],
  },
};

type Row = Record<string, string | number | null> & { id: string };
const brl = (v: unknown) => `R$ ${Number(v ?? 0).toFixed(2).replace(".", ",")}`;

export function Cadastro({ table }: { table: Table }) {
  const { title, fields } = cfg[table];
  const [rows, setRows] = useState<Row[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [categories, setCategories] = useState<Group[]>([]);
  const empty = Object.fromEntries(fields.map((f) => [f.k, ""]));
  const [form, setForm] = useState<Record<string, string>>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [portal, setPortal] = useState<{ id: string; name: string } | null>(null);

  const load = useCallback(async () => {
    const [{ data }, { data: g }, { data: c }] = await Promise.all([
      supabase.from(table).select("*").order("name"),
      supabase.from("groups").select("id,name").order("name"),
      supabase.from("product_categories").select("id,name").order("name"),
    ]);
    setRows((data ?? []) as unknown as Row[]);
    setGroups(g ?? []);
    setCategories(c ?? []);
  }, [table]);
  useEffect(() => { setForm(empty); setEditing(null); void load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form["name"]?.trim()) { toast.error("Informe o nome."); return; }
    const payload: Record<string, string | number | null> = {};
    for (const f of fields) {
      const v = form[f.k] ?? "";
      payload[f.k] = f.type === "money" ? Number(v.replace(",", ".")) || 0 : f.type === "group" || f.type === "category" ? v || null : f.k === "unit" ? v.trim().toUpperCase() || "KG" : v.trim();
    }
    const q = editing
      ? supabase.from(table).update(payload as never).eq("id", editing)
      : supabase.from(table).insert(payload as never);
    const { error } = await q;
    if (error) { toast.error(table === "product_categories" && error.code === "23505" ? "Já existe uma categoria com esse nome." : "Não foi possível salvar."); return; }
    toast.success(editing ? "Alterado." : "Cadastrado.");
    setForm(empty); setEditing(null); void load();
  }

  async function remove(id: string) {
    if (!confirm("Excluir este cadastro?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) { toast.error(table === "product_categories" && error.code === "23503" ? "Esta categoria está em uso. Altere a categoria dos produtos antes de excluí-la." : "Não foi possível excluir."); return; }
    toast.success("Excluído."); void load();
  }

  const show = (r: Row, f: Field) =>
    f.type === "money" ? `${f.k === "cost_price" ? "Custo" : "Venda"} ${brl(r[f.k])}` : f.type === "group" ? groups.find((g) => g.id === r[f.k])?.name ?? "Sem grupo" : f.type === "category" ? categories.find((c) => c.id === r[f.k])?.name ?? "Sem categoria" : String(r[f.k] ?? "");

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="grid gap-3 rounded-2xl bg-card p-4 shadow-sm sm:grid-cols-2">
        <h2 className="text-lg font-bold text-heading sm:col-span-2">{editing ? "Editar" : "Novo cadastro"} — {title}</h2>
        {fields.map((f) => (
          <label key={f.k} className="grid gap-1 text-sm font-medium">
            {f.l}
            {f.type === "group" || f.type === "category" ? (
              <select aria-label={f.l} className="h-10 rounded-md border bg-background px-3" value={form[f.k] ?? ""}
                onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}>
                <option value="">{f.type === "category" ? "Sem categoria" : "Sem grupo"}</option>
                {(f.type === "category" ? categories : groups).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            ) : (
              <Input value={form[f.k] ?? ""} inputMode={f.type === "money" ? "decimal" : undefined}
                placeholder={f.type === "money" ? "0,00" : undefined}
                onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} />
            )}
          </label>
        ))}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit">{editing ? "Salvar alterações" : "Cadastrar"}</Button>
          {editing && <Button type="button" variant="outline" onClick={() => { setForm(empty); setEditing(null); }}>Cancelar</Button>}
        </div>
      </form>
      <div className="space-y-2">
        {rows.length === 0 && <p className="text-muted-foreground">Nenhum cadastro ainda.</p>}
        {rows.map((r) => (
          <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-card p-3 shadow-sm">
            <div className="min-w-0">
              <p className="truncate font-semibold">{String(r["name"])}</p>
              <p className="truncate text-sm text-muted-foreground">{fields.slice(1).map((f) => show(r, f)).filter(Boolean).join(" · ")}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              {table === "schools" && <Button size="icon" variant="ghost" aria-label="Acesso ao Portal da Escola" title="Acesso ao Portal da Escola" onClick={() => setPortal({ id: r.id, name: String(r["name"]) })}><KeyRound className="size-4 text-primary" /></Button>}
              <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => {
                setEditing(r.id);
                setForm(Object.fromEntries(fields.map((f) => [f.k, r[f.k] == null ? "" : f.type === "money" ? String(r[f.k]).replace(".", ",") : String(r[f.k])])));
              }}><Pencil className="size-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Excluir" onClick={() => void remove(r.id)}><Trash2 className="size-4 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>
      {table === "schools" && <PortalAcesso school={portal} onClose={() => setPortal(null)} />}
    </div>
  );
}
