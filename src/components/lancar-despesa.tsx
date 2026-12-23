import { AccountSelect, useAccounts } from "@/components/contas";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { todayISO } from "@/lib/access";
import { parseAmount } from "@/lib/financeiro";
import { useExpenseCategories } from "@/components/despesas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const METHODS = ["Dinheiro", "PIX", "Transferência", "Boleto", "Cartão"];
const sel = "h-12 w-full rounded-xl border bg-background px-3";

/** Quick expense from the dashboard: saved as a saída in Controle de Caixa. */
export function LancarDespesa({ onClose }: { onClose: () => void }) {
  const { cats } = useExpenseCategories();
  const { accounts, defaultId, failed, ready } = useAccounts();
  const [accountId, setAccountId] = useState("");
  useEffect(() => { if (ready && !accountId) setAccountId(defaultId); }, [ready, defaultId, accountId]);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [method, setMethod] = useState("Dinheiro");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const first = cats?.[0];
    if (first && !category) setCategory(first.name);
  }, [cats, category]);

  async function save() {
    if (saving) return;
    if (!accountId || failed) { toast.error("Escolha uma conta."); return; }
    const value = parseAmount(amount);
    if (value === null) { toast.error("Informe um valor maior que zero."); return; }
    if (!date) { toast.error("Informe a data."); return; }
    setSaving(true);
    const { error } = await supabase.from("cash_entries").insert({
      account_id: accountId, kind: "saida", amount: value, entry_date: date, method, category: category || "Despesas", description: description.trim(),
    });
    setSaving(false);
    if (error) { toast.error("Não foi possível salvar a despesa."); return; }
    toast.success("Despesa lançada no caixa!");
    onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Lançar despesa</DialogTitle>
          <DialogDescription>Entra como saída no Controle de Caixa.</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div><Label htmlFor="d-valor">Valor (R$)</Label>
            <Input id="d-valor" inputMode="decimal" autoFocus placeholder="0,00" className="h-14 text-2xl font-bold" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          <div><Label htmlFor="d-cat">Categoria</Label>
            <select id="d-cat" className={sel} value={category} disabled={!cats} onChange={(e) => setCategory(e.target.value)}>
              {!cats && <option>Carregando…</option>}
              {cats?.map((c) => <option key={c.id}>{c.name}</option>)}
            </select></div>
          <div><Label htmlFor="d-forma">Forma de pagamento</Label>
            <select id="d-forma" className={sel} value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></div>
          <AccountSelect accounts={accounts} value={accountId} onChange={setAccountId} />
          <div><Label htmlFor="d-desc">Descrição (opcional)</Label>
            <Input id="d-desc" className="h-12" placeholder="Ex.: Posto da BR, pneu furado" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div><Label htmlFor="d-data">Data</Label>
            <Input id="d-data" type="date" className="h-12" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <DialogFooter><Button type="submit" className="h-12 w-full font-bold uppercase" disabled={saving || !cats || !ready || failed || !accountId}>Salvar despesa</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
