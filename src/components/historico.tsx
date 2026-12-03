import { useCallback, useEffect, useState } from "react";
import { ChevronDown, MessageCircle, Printer, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBrand } from "@/hooks/use-brand";
import { deliveryMessage, waLink } from "@/lib/whatsapp";
import { ComprovanteModal, type Receipt } from "@/components/comprovante";
import { deleteDelivery, filterDeliveries, historyDeliverySelect, type HistoryDelivery } from "@/lib/delivery-history";
import { EditarEntrega } from "@/components/editar-entrega";
import { isInvoiced } from "@/lib/financeiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const brl = (n: number) => `R$ ${Number(n).toFixed(2).replace(".", ",")}`;
const br = (d: string) => d.split("-").reverse().join("/");

export function Historico() {
  const [rows, setRows] = useState<HistoryDelivery[] | null>(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [school, setSchool] = useState("");
  const [removing, setRemoving] = useState<HistoryDelivery | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState<HistoryDelivery | null>(null);
  const { brand, logoUrl, loading: brandLoading } = useBrand();
  const [view, setView] = useState<{ r: Receipt; wa: string | null } | null>(null);
  const load = useCallback(async () => {
    setError(false);
    try {
      const { data, error: fetchError } = await supabase.from("deliveries")
        .select(historyDeliverySelect)
        .order("delivery_date", { ascending: false }).order("created_at", { ascending: false });
      if (fetchError) throw fetchError;
      setRows(data ?? []);
    } catch { setError(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function confirmDelete() {
    if (!removing || deleting) return;
    setDeleting(true);
    try {
      await deleteDelivery(removing.id);
      setRows((current) => current?.filter((row) => row.id !== removing.id) ?? []);
      setOpen((current) => current === removing.id ? null : current);
      setRemoving(null);
      toast.success("Entrega excluída.");
    } catch { toast.error("Não foi possível excluir a entrega. Se ela já está em uma fatura, exclua ou edite a fatura primeiro."); }
    finally { setDeleting(false); }
  }

  const schools = Array.from(new Map((rows ?? []).map((row) => [row.school_id ?? row.school_name, row.school_name])).entries())
    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  const invalidDates = Boolean(start && end && start > end);
  const filtered = filterDeliveries(rows ?? [], start, end, school);

  return (
    <TooltipProvider>
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-heading">Histórico de Entregas</h1>
      <section aria-label="Filtros do histórico" className="grid grid-cols-2 gap-4 border-b pb-5">
        <label className="grid min-w-0 gap-2 text-sm font-semibold text-muted-foreground">Início
          <Input type="date" className="h-12 min-w-0 rounded-xl bg-card" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="grid min-w-0 gap-2 text-sm font-semibold text-muted-foreground">Fim
          <Input type="date" className="h-12 min-w-0 rounded-xl bg-card" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        <label className="col-span-2 grid gap-2 text-sm font-semibold text-muted-foreground">Escola
          <select className="h-12 w-full min-w-0 rounded-xl border bg-card px-3 text-foreground" value={school} onChange={(e) => setSchool(e.target.value)}>
            <option value="">Todas</option>{schools.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select></label>
        {(start || end || school) && <Button variant="ghost" className="col-span-2 justify-self-start" onClick={() => { setStart(""); setEnd(""); setSchool(""); }}>Limpar filtros</Button>}
      </section>
      {invalidDates && <p role="alert" className="text-sm text-destructive">A data final deve ser igual ou posterior à inicial.</p>}
      {error ? <div role="alert" className="space-y-3"><p className="text-destructive">Não foi possível carregar as entregas.</p><Button variant="outline" onClick={() => void load()}>Tentar novamente</Button></div>
        : rows === null ? <p className="text-muted-foreground">Carregando…</p>
        : rows.length === 0 ? <p className="py-6 text-muted-foreground">Nenhuma entrega salva ainda.</p>
        : filtered.length === 0 ? <p className="py-6 text-muted-foreground">Nenhuma entrega encontrada para estes filtros.</p>
        : filtered.map((d) => {
          const locked = isInvoiced(d.delivery_items);
          const items = d.delivery_items.map((i) => ({ product_name: i.product_name, quantity: Number(i.quantity), unit_price: Number(i.unit_price), unit: i.unit ?? "" }));
          const link = brand.whatsapp_enabled ? waLink(d.schools?.whatsapp ?? "", deliveryMessage({ company: brand.company_name, slogan: brand.slogan, cnpj: brand.cnpj,
            order: d.order_number, school: d.school_name, date: d.delivery_date, items })) : null;
          const r: Receipt = { order_number: d.order_number, date: d.delivery_date, school: d.school_name,
            school_cnpj: d.schools?.cnpj ?? "", school_city: d.schools?.city ?? "", items };
          return (
            <article key={d.id} className="rounded-2xl border bg-card" aria-label={`Entrega ${d.order_number ?? ""} — ${d.school_name}`}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:p-5">
                <Button variant="ghost" aria-label={`Visualizar entrega ${d.order_number ?? ""}`} aria-expanded={open === d.id}
                  className="h-auto min-w-0 justify-start whitespace-normal p-0 text-left hover:bg-transparent"
                  onClick={() => setOpen(open === d.id ? null : d.id)}>
                  <div className="min-w-0">
                    <p className="break-words text-base font-bold sm:text-lg">{d.school_name}</p>
                    <p className="mt-1 text-sm font-normal text-muted-foreground">{br(d.delivery_date)} · {brl(d.total)}</p>
                    {locked && <span className="mt-1 inline-block rounded-full bg-primary/15 px-2 py-0.5 text-xs font-bold uppercase text-primary">Faturada</span>}
                  </div>
                  <ChevronDown className={`shrink-0 text-muted-foreground motion-safe:transition-transform ${open === d.id ? "rotate-180" : ""}`} />
                </Button>
                <div className="col-span-2 flex shrink-0 justify-end gap-2 sm:col-span-1">
                  <Tooltip><TooltipTrigger asChild><span tabIndex={locked ? 0 : -1}><Button variant="ghost" size="icon" disabled={locked || brandLoading} className="size-11 rounded-xl text-primary"
                    aria-label={`Editar entrega ${d.order_number ?? ""}`} onClick={() => setEditing(d)}><Pencil /></Button></span></TooltipTrigger><TooltipContent>{locked ? "Entrega faturada: edição bloqueada" : "Editar entrega"}</TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild><Button variant="secondary" size="icon" disabled={brandLoading}
                    className="size-11 rounded-xl" aria-label={`Reimprimir entrega ${d.order_number ?? ""}`} onClick={() => setView({ r, wa: link })}><Printer /></Button></TooltipTrigger><TooltipContent>Ver comprovante e reimprimir</TooltipContent></Tooltip>
                  <Tooltip><TooltipTrigger asChild><span tabIndex={locked ? 0 : -1}><Button variant="ghost" size="icon" disabled={locked} className="size-11 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
                    aria-label={`Excluir entrega ${d.order_number ?? ""}`} onClick={() => setRemoving(d)}><Trash2 /></Button></span></TooltipTrigger><TooltipContent>{locked ? "Comprovante bloqueado: entrega vinculada a uma fatura" : "Excluir entrega"}</TooltipContent></Tooltip>
                </div>
              </div>
              {open === d.id && (
                <div className="space-y-2 border-t p-4 text-sm">
                  {d.order_number != null && <p className="font-semibold">Pedido #{String(d.order_number).padStart(5, "0")}</p>}
                  {d.delivery_items.map((i, n) => (
                    <p key={n}><b>{i.product_name}</b> — {Number(i.quantity).toString().replace(".", ",")} x {brl(i.unit_price)} = {brl(i.subtotal)}</p>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button disabled={brandLoading} onClick={() => setView({ r, wa: link })}><Printer /> Ver comprovante</Button>
                    {link && <Button variant="secondary" asChild><a href={link} target="_blank" rel="noreferrer"><MessageCircle /> Reenviar no WhatsApp</a></Button>}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      {view && <ComprovanteModal r={view.r} brand={brand} logoUrl={logoUrl} waUrl={view.wa} onClose={() => setView(null)} />}
      {editing && <EditarEntrega delivery={editing} onClose={() => setEditing(null)} onSaved={(updated) => {
        setRows((current) => current?.map((d) => d.id === updated.id ? updated : d) ?? []);
        setEditing(null);
        const items = updated.delivery_items.map((i) => ({ product_name: i.product_name, quantity: Number(i.quantity), unit_price: Number(i.unit_price), unit: i.unit ?? "" }));
        const wa = brand.whatsapp_enabled ? waLink(updated.schools?.whatsapp ?? "", deliveryMessage({ company: brand.company_name, slogan: brand.slogan, cnpj: brand.cnpj, order: updated.order_number, school: updated.school_name, date: updated.delivery_date, items })) : null;
        setView({ r: { order_number: updated.order_number, date: updated.delivery_date, school: updated.school_name, school_cnpj: updated.schools?.cnpj ?? "", school_city: updated.schools?.city ?? "", items }, wa });
      }} />}
      <AlertDialog open={Boolean(removing)} onOpenChange={(value) => { if (!value && !deleting) setRemoving(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir entrega?</AlertDialogTitle>
            <AlertDialogDescription>A entrega de {removing?.school_name}, em {removing ? br(removing.delivery_date) : ""}, e todos os seus produtos serão excluídos definitivamente. Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>{deleting ? "Excluindo…" : "Excluir entrega"}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  );
}
