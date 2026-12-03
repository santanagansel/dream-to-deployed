import { useState } from "react";
import { Printer, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type HistoryDelivery, readHistoryDelivery } from "@/lib/delivery-history";
import { editedDeliveryTotal, parseDeliveryQuantity, saveDeliveryEdit, validateDeliveryEdit } from "@/lib/delivery-edit";
import { deliveredByProduct, remainingQty, exceedsContract } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function EditarEntrega({ delivery, onClose, onSaved }: {
  delivery: HistoryDelivery; onClose: () => void; onSaved: (delivery: HistoryDelivery) => void;
}) {
  const [draft, setDraft] = useState(() => delivery.delivery_items.flatMap((i) => i.id ? [{ id: i.id, quantity: String(i.quantity).replace(".", ","), removed: false }] : []));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const items = draft.filter((i) => !i.removed).map((i) => ({ id: i.id, quantity: parseDeliveryQuantity(i.quantity) }));
  const valid = items.length > 0 && items.every((i) => Number.isFinite(i.quantity) && i.quantity > 0);
  const total = valid ? editedDeliveryTotal(delivery, items) : null;

  async function save() {
    if (saving) return;
    setSaving(true); setError("");
    try {
      if (!saved) {
        validateDeliveryEdit(delivery, items);
        if (delivery.school_id) {
          const delta: Record<string, number> = {};
          for (const original of delivery.delivery_items) {
            if (!original.product_id) continue;
            const edited = items.find((i) => i.id === original.id);
            delta[original.product_id] = (delta[original.product_id] ?? 0) + (edited?.quantity ?? 0) - Number(original.quantity);
          }
          if (Object.values(delta).some((q) => q > 0)) {
            const [contract, delivered] = await Promise.all([
              supabase.from("school_products").select("product_id,contracted_qty").eq("school_id", delivery.school_id),
              supabase.from("delivery_items").select("product_id,quantity,deliveries!inner(school_id)").eq("deliveries.school_id", delivery.school_id),
            ]);
            if (contract.error || delivered.error) throw new Error("Não foi possível consultar o saldo do contrato. Tente novamente.");
            const quantities = deliveredByProduct(delivered.data ?? []);
            for (const c of contract.data ?? []) {
              const extra = delta[c.product_id] ?? 0;
              const balance = remainingQty(Number(c.contracted_qty), quantities[c.product_id] ?? 0);
              const original = delivery.delivery_items.find((i) => i.product_id === c.product_id);
              if (extra > 0 && exceedsContract(balance, extra) && !window.confirm(`Atenção: o saldo do contrato de ${original?.product_name ?? "produto"} é ${balance} ${original?.unit ?? ""}. Deseja continuar mesmo assim?`)) return;
            }
          }
        }
        await saveDeliveryEdit(delivery, items);
        setSaved(true);
      }
      const updated = await readHistoryDelivery(delivery.id);
      toast.success("Entrega atualizada.");
      onSaved(updated);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar as alterações."); }
    finally { setSaving(false); }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className="flex max-h-[90dvh] flex-col gap-4 sm:max-w-lg" onInteractOutside={(e) => { if (saving) e.preventDefault(); }} onEscapeKeyDown={(e) => { if (saving) e.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>Editar entrega #{String(delivery.order_number ?? 0).padStart(5, "0")}</DialogTitle>
        <DialogDescription>{delivery.school_name} · {delivery.delivery_date.split("-").reverse().join("/")}</DialogDescription>
      </DialogHeader>
      <div className="min-h-0 space-y-3 overflow-y-auto pr-1">
        {draft.map((item) => {
          const original = delivery.delivery_items.find((i) => i.id === item.id);
          if (!original) return null;
          return <div key={item.id} className="border-b pb-3">
            <div className="flex items-center justify-between gap-2">
              <p className={`min-w-0 break-words font-semibold ${item.removed ? "text-muted-foreground line-through" : ""}`}>{original.product_name}</p>
              <Button variant="ghost" size="icon" className={item.removed ? "shrink-0" : "shrink-0 text-destructive"} disabled={saving || saved}
                aria-label={`${item.removed ? "Restaurar" : "Retirar"} ${original.product_name}`} title={item.removed ? "Restaurar produto" : "Retirar produto"}
                onClick={() => setDraft((current) => current.map((i) => i.id === item.id ? { ...i, removed: !i.removed } : i))}>{item.removed ? <Undo2 /> : <Trash2 />}</Button>
            </div>
            {item.removed ? <p className="text-sm text-muted-foreground">Retirado da entrega</p> : <div className="mt-2 flex items-end justify-between gap-3">
              <label className="grid w-32 shrink-0 gap-1 text-xs font-semibold text-muted-foreground">Quantidade ({original.unit ?? "KG"})
                <Input inputMode="decimal" className="h-11" value={item.quantity} disabled={saving || saved}
                  aria-label={`Quantidade de ${original.product_name}`} onChange={(e) => setDraft((current) => current.map((i) => i.id === item.id ? { ...i, quantity: e.target.value } : i))} />
              </label>
              <div className="min-w-0 text-right text-sm"><p className="text-xs text-muted-foreground">{money(Number(original.unit_price))} / {original.unit ?? "KG"}</p>
                <p className="break-words font-semibold">{Number.isFinite(parseDeliveryQuantity(item.quantity)) ? money(Math.round(parseDeliveryQuantity(item.quantity) * Number(original.unit_price) * 100) / 100) : "—"}</p></div>
            </div>}
          </div>;
        })}
      </div>
      <div className="flex justify-between gap-3 border-t pt-3 font-bold"><span>Total da entrega</span><span>{total === null ? "—" : money(total)}</span></div>
      {!items.length && <p role="alert" className="text-sm text-destructive">Mantenha pelo menos um produto na entrega.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{saved ? "Alterações salvas, mas não foi possível abrir o comprovante. Tente abrir novamente." : error}</p>}
      <DialogFooter className="gap-2">
        <Button variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button>
        <Button variant="highlight" disabled={saving || (!saved && !valid)} onClick={() => void save()}><Printer />{saving ? "Salvando…" : saved ? "Abrir comprovante" : "Salvar e reimprimir"}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}