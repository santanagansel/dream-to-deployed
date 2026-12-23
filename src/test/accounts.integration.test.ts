import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const token = process.env["HORTANET_ACCOUNTS_TEST_TOKEN"];
describe.skipIf(!token)("contas — operações reais com sessão de teste", () => {
 const client = createClient(import.meta.env["VITE_SUPABASE_URL"], import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"], { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
 const ids: string[] = []; const entries: string[] = []; const invoices: string[] = []; const transfers: string[] = [];
 let cash = ""; let bank = "";
 const balance = async (id: string) => { const r = await client.rpc("account_balances", { _until: "2026-12-31" }); expect(r.error).toBeNull(); return Number(r.data.find((a: { id: string }) => a.id === id)?.balance); };
 const newInvoice = async () => { const r = await client.from("invoices").insert({ school_name: "Escola teste de contas", total: 75, status: "pendente", issue_date: "2026-12-10" }).select("id").single(); expect(r.error).toBeNull(); invoices.push(r.data!.id); return r.data!.id; };
 const pay = (id: string, date = "2026-12-10") => client.rpc("pay_invoice_in_account", { _invoice_id: id, _paid_at: date, _method: "PIX", _fiscal_note_number: "NF 123", _account_id: bank });
 beforeAll(async () => {
  for (const [name,kind,value] of [["Dinheiro teste", "cash", 100], ["Banco teste", "bank", 200]]) {
   const r = await client.rpc("save_financial_account", { _id: null, _name: name, _kind: kind, _bank: "", _opening_balance: value, _opening_date: "2026-12-01", _is_default: false }); expect(r.error).toBeNull(); ids.push(r.data as string);
  }
  cash = ids[0]!; bank = ids[1]!;
 });
 afterAll(async () => {
  for (const id of invoices) { await client.rpc("unpay_invoice", { _invoice_id: id }); await client.from("invoices").delete().eq("id", id); }
  for (const id of entries) await client.rpc("delete_cash_entry", { _entry_id: id });
  for (const id of transfers) await client.from("account_transfers").delete().eq("id", id);
  for (const id of ids) await client.from("financial_accounts").delete().eq("id", id);
 });
 it("transferência atualiza as duas contas e exclusão desfaz ambas", async () => {
  const r = await client.from("account_transfers").insert({ source_id: cash, destination_id: bank, amount: 40, transfer_date: "2026-12-10" }).select("id").single(); expect(r.error).toBeNull(); transfers.push(r.data!.id);
  expect(await balance(cash)).toBe(60); expect(await balance(bank)).toBe(240);
  const sum = await client.rpc("account_month_totals", { _account_id: cash, _start: "2026-12-01", _end: "2026-12-31" }); expect(sum.error).toBeNull(); expect(Number(sum.data[0].entradas)).toBe(0); expect(Number(sum.data[0].saidas)).toBe(0); expect(Number(sum.data[0].transfer_out)).toBe(40);
  expect((await client.from("account_transfers").delete().eq("id", r.data!.id)).error).toBeNull(); expect(await balance(cash)).toBe(100); expect(await balance(bank)).toBe(200);
 });
 it("rejeita mesma conta e data anterior ao saldo inicial", async () => {
  expect((await client.from("account_transfers").insert({ source_id: cash, destination_id: cash, amount: 10, transfer_date: "2026-12-10" })).error).not.toBeNull();
  expect((await client.from("account_transfers").insert({ source_id: cash, destination_id: bank, amount: 10, transfer_date: "2026-11-30" })).error).not.toBeNull();
 });
 it("contas de outro proprietário não são aceitas", async () => {
  expect((await client.from("account_transfers").insert({ source_id: cash, destination_id: "00000000-0000-0000-0000-000000000001", amount: 10, transfer_date: "2026-12-10" })).error).not.toBeNull();
  const r = await client.from("financial_accounts").select("id"); expect(r.error).toBeNull(); expect(r.data?.every((a) => ids.includes(a.id))).toBe(true);
 });
 it("entrada e despesa movimentam só a conta escolhida", async () => {
  const r = await client.from("cash_entries").insert([{ account_id: cash, kind: "entrada", amount: 80, entry_date: "2026-12-10" }, { account_id: cash, kind: "saida", amount: 30, entry_date: "2026-12-10" }]).select("id"); expect(r.error).toBeNull(); const created = r.data ?? []; entries.push(...created.map((a) => a.id)); expect(await balance(cash)).toBe(150); expect(await balance(bank)).toBe(200);
  expect((await client.from("financial_accounts").update({ opening_balance: 999 }).eq("id", cash)).error).not.toBeNull();
  for (const a of created) expect((await client.rpc("delete_cash_entry", { _entry_id: a.id })).error).toBeNull();
 });
 it("estorno em Recebidos restitui saldo e retira a nota fiscal", async () => {
  const id = await newInvoice(); expect((await pay(id)).error).toBeNull(); expect(await balance(bank)).toBe(275);
  expect((await client.rpc("unpay_invoice", { _invoice_id: id })).error).toBeNull(); expect(await balance(bank)).toBe(200);
  const r = await client.from("invoices").select("status,fiscal_note_number,paid_at").eq("id", id).single(); expect(r.data).toEqual({ status: "pendente", fiscal_note_number: null, paid_at: null });
 });
 it("excluir recebimento no Caixa segue o mesmo estorno", async () => {
  const id = await newInvoice(); expect((await pay(id)).error).toBeNull(); const r = await client.from("cash_entries").select("id,account_id").eq("invoice_id", id).single(); expect(r.error).toBeNull(); expect(r.data?.account_id).toBe(bank);
  expect((await client.rpc("delete_cash_entry", { _entry_id: r.data!.id })).error).toBeNull(); expect(await balance(bank)).toBe(200);
  const inv = await client.from("invoices").select("status,fiscal_note_number,paid_at").eq("id", id).single(); expect(inv.data).toEqual({ status: "pendente", fiscal_note_number: null, paid_at: null });
 });
 it("falha de vínculo no recebimento reverte a fatura inteira", async () => {
  const id = await newInvoice(); expect((await pay(id, "2026-11-30")).error).not.toBeNull(); const r = await client.from("invoices").select("status,fiscal_note_number").eq("id", id).single(); expect(r.data).toEqual({ status: "pendente", fiscal_note_number: null }); expect(await balance(bank)).toBe(200);
 });
 it("registros antigos sem conta não alteram saldos das contas", async () => {
  const r = await client.from("cash_entries").insert({ kind: "entrada", amount: 999, entry_date: "2026-12-10" }).select("id").single(); expect(r.error).toBeNull(); entries.push(r.data!.id); expect(await balance(cash)).toBe(100); expect(await balance(bank)).toBe(200); expect((await client.rpc("delete_cash_entry", { _entry_id: r.data!.id })).error).toBeNull();
 });
});
