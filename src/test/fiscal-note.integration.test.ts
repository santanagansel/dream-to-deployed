import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

// Run only with an authorized temporary session and a dedicated test invoice.
const token = process.env["HORTANET_TEST_TOKEN"];
const invoiceId = process.env["HORTANET_TEST_INVOICE"];
describe.skipIf(!token || !invoiceId)("nota fiscal — recebimento real", () => {
  const client = createClient(import.meta.env["VITE_SUPABASE_URL"], import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"], {
    global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false },
  });
  const readInvoice = () => client.from("invoices").select("status,fiscal_note_number").eq("id", invoiceId!).single();
  it("grava a nota na fatura e no Caixa, e desfazer desvincula a nota", async () => {
    expect((await client.rpc("unpay_invoice", { _invoice_id: invoiceId })).error).toBeNull();
    expect((await client.rpc("pay_invoice_with_note", { _invoice_id: invoiceId, _paid_at: "2026-12-21", _method: "PIX", _fiscal_note_number: "  NF-e 003.120  " })).error).toBeNull();
    expect((await readInvoice()).data).toEqual({ status: "pago", fiscal_note_number: "NF-e 003.120" });
    const cash = await client.from("cash_entries").select("description").eq("invoice_id", invoiceId!).single();
    expect(cash.error).toBeNull();
    expect(cash.data?.description).toContain("Nota Fiscal: NF-e 003.120");
    expect((await client.rpc("unpay_invoice", { _invoice_id: invoiceId })).error).toBeNull();
    expect((await readInvoice()).data).toEqual({ status: "pendente", fiscal_note_number: null });
  });
  it("remover a entrada vinculada pelo Caixa também desvincula a nota", async () => {
    expect((await client.rpc("pay_invoice_with_note", { _invoice_id: invoiceId, _paid_at: "2026-12-21", _method: "PIX", _fiscal_note_number: "1042" })).error).toBeNull();
    const cash = await client.from("cash_entries").select("id").eq("invoice_id", invoiceId!).single();
    expect(cash.error).toBeNull();
    expect((await client.rpc("delete_cash_entry", { _entry_id: cash.data!.id })).error).toBeNull();
    expect((await readInvoice()).data).toEqual({ status: "pendente", fiscal_note_number: null });
  });
  it("permite receber sem número e rejeita uma nota longa sem efetivar o recebimento", async () => {
    expect((await client.rpc("pay_invoice_with_note", { _invoice_id: invoiceId, _paid_at: "2026-12-21", _method: "PIX", _fiscal_note_number: "x".repeat(81) })).error).not.toBeNull();
    expect((await readInvoice()).data).toEqual({ status: "pendente", fiscal_note_number: null });
    expect((await client.rpc("pay_invoice_with_note", { _invoice_id: invoiceId, _paid_at: "2026-12-21", _method: "PIX", _fiscal_note_number: "" })).error).toBeNull();
    expect((await readInvoice()).data).toEqual({ status: "pago", fiscal_note_number: null });
    expect((await client.rpc("unpay_invoice", { _invoice_id: invoiceId })).error).toBeNull();
  });
});