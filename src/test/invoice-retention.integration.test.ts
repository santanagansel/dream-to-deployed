import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const token = process.env["HORTANET_RETENTION_TEST_TOKEN"];
describe.skipIf(!token)("retenção — recebimento e estorno reais", () => {
  const client = createClient(import.meta.env["VITE_SUPABASE_URL"], import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"], {
    global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false },
  });
  let account = "";
  const invoices: string[] = [];
  const newInvoice = async (total = 100) => {
    const r = await client.from("invoices").insert({ school_name: "Verificação retenção", total, issue_date: "2026-12-23" }).select("id").single();
    expect(r.error).toBeNull(); const id = r.data!.id; invoices.push(id); return id;
  };
  const pay = (id: string, mode = "percent", value = 10, accountId = account) => client.rpc("pay_invoice_with_retention", {
    _invoice_id: id, _paid_at: "2026-12-23", _method: "PIX", _fiscal_note_number: "NF teste retenção", _account_id: accountId, _retention_mode: mode, _retention_value: value,
  });
  const read = (id: string) => client.from("invoices").select("total,status,retention_amount,retention_mode,retention_value,fiscal_note_number").eq("id", id).single();
  const entries = (id: string) => client.from("cash_entries").select("id,kind,amount,category,account_id,entry_date,description").eq("invoice_id", id);
  beforeAll(async () => {
    const r = await client.rpc("save_financial_account", { _id: null, _name: "Verificação retenção", _kind: "bank", _bank: "", _opening_balance: 0, _opening_date: "2026-12-01", _is_default: false });
    expect(r.error).toBeNull(); account = r.data as string;
  });
  afterAll(async () => {
    for (const id of invoices) {
      expect((await client.rpc("unpay_invoice", { _invoice_id: id })).error).toBeNull();
      expect((await client.from("invoices").delete().eq("id", id)).error).toBeNull();
    }
    if (account) expect((await client.from("financial_accounts").delete().eq("id", account)).error).toBeNull();
  });
  it("preserva fatura de 100, lança entrada de 100 e Impostos de 10, saldo 90", async () => {
    const id = await newInvoice(); expect((await pay(id)).error).toBeNull();
    expect((await read(id)).data).toMatchObject({ total: 100, status: "pago", retention_amount: 10, retention_mode: "percent", retention_value: 10 });
    const r = await entries(id); expect(r.error).toBeNull(); expect(r.data).toHaveLength(2);
    expect(r.data).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "entrada", amount: 100, account_id: account, entry_date: "2026-12-23" }),
      expect.objectContaining({ kind: "saida", amount: 10, category: "Impostos", account_id: account, entry_date: "2026-12-23", description: expect.stringContaining("NF teste retenção") }),
    ]));
    const b = await client.rpc("account_balances", { _until: "2026-12-31" }); expect(b.error).toBeNull(); expect(Number(b.data.find((a: { id: string }) => a.id === account)?.balance)).toBe(90);
    expect((await pay(id)).error).not.toBeNull(); expect((await entries(id)).data).toHaveLength(2);
    expect((await client.rpc("unpay_invoice", { _invoice_id: id })).error).toBeNull();
    expect((await entries(id)).data).toEqual([]); expect((await read(id)).data).toMatchObject({ status: "pendente", retention_amount: 0, retention_mode: null, retention_value: null, fiscal_note_number: null });
  }, 20_000);
  it("valor em reais e exclusão do imposto no Caixa estornam os dois lançamentos", async () => {
    const id = await newInvoice(); expect((await pay(id, "amount", 10)).error).toBeNull();
    const expense = (await entries(id)).data!.find((e) => e.kind === "saida")!;
    expect((await client.rpc("delete_cash_entry", { _entry_id: expense.id })).error).toBeNull();
    expect((await entries(id)).data).toEqual([]); expect((await read(id)).data).toMatchObject({ status: "pendente", retention_amount: 0 });
  });
  it("exclusão da entrada no Caixa também remove o imposto", async () => {
    const id = await newInvoice(); expect((await pay(id)).error).toBeNull();
    const entry = (await entries(id)).data!.find((e) => e.kind === "entrada")!;
    expect((await client.rpc("delete_cash_entry", { _entry_id: entry.id })).error).toBeNull();
    expect((await entries(id)).data).toEqual([]); expect((await read(id)).data?.retention_amount).toBe(0);
  });
  it("sem retenção não cria despesa; percentual fracionário arredonda em centavos", async () => {
    const id = await newInvoice(); expect((await pay(id, "amount", 0)).error).toBeNull(); expect((await entries(id)).data).toHaveLength(1);
    const fractional = await newInvoice(99.99); expect((await pay(fractional, "percent", 10.5)).error).toBeNull(); expect((await read(fractional)).data?.retention_amount).toBe(10.5);
  });
  it("valores inválidos e conta inválida não deixam recebimento parcial", async () => {
    const id = await newInvoice();
    for (const [mode, value] of [["amount", -1], ["amount", 100], ["percent", 100], ["invalid", 10]] as const) expect((await pay(id, mode, value)).error).not.toBeNull();
    expect((await pay(id, "percent", 10, "00000000-0000-0000-0000-000000000001")).error).not.toBeNull();
    expect((await read(id)).data).toMatchObject({ status: "pendente", retention_amount: 0, fiscal_note_number: null }); expect((await entries(id)).data).toEqual([]);
  });
});