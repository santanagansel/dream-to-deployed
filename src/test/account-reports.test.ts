import { describe, expect, it } from "vitest";
import { accountReportTable, allAccountRows, type AccountSummary, type AccountLine } from "@/lib/account-reports";
import { brl } from "@/lib/financeiro";

const summaries: AccountSummary[] = [
  { id: "cash", name: "Dinheiro em mãos", anterior: 100, entradas: 80, saidas: 30, transferIn: 0, transferOut: 40 },
  { id: "bank", name: "Banco", anterior: 200, entradas: 0, saidas: 0, transferIn: 40, transferOut: 0 },
];
describe("relatórios de contas", () => {
  it("mostra os saldos por conta e o total geral sem tratar transferências como receita ou despesa", () => {
    const table = accountReportTable("saldos", summaries, []);
    expect(table.rows[0]?.slice(1)).toEqual([brl(100), brl(80), brl(30), brl(0), brl(40), brl(110)]);
    expect(table.rows[1]?.[6]).toBe(brl(240));
    expect(table.foot?.slice(1)).toEqual([brl(300), brl(80), brl(30), brl(40), brl(40), brl(350)]);
  });
  it("identifica os dois lados da transferência no extrato e mantém o saldo geral", () => {
    const lines: AccountLine[] = [
      { id: "t", accountId: "cash", entry_date: "2026-12-23", description: "Transferência para Banco", amount: 40, kind: "saida", transfer: true },
      { id: "t", accountId: "bank", entry_date: "2026-12-23", description: "Transferência de Dinheiro em mãos", amount: 40, kind: "entrada", transfer: true },
    ];
    const table = accountReportTable("movimentacao", summaries, lines);
    expect(table.rows).toHaveLength(2);
    expect(table.rows.find((r) => r[1] === "Banco")?.slice(3)).toEqual(["Transferência recebida", brl(40), "—"]);
    expect(table.rows.find((r) => r[1] === "Dinheiro em mãos")?.slice(3)).toEqual(["Transferência enviada", "—", brl(40)]);
    expect(table.kpis[2]?.value).toBe(brl(350));
  });
  it("o filtro de uma conta só totaliza essa conta", () => {
    expect(accountReportTable("saldos", summaries.filter((a) => a.id === "bank"), []).foot?.[6]).toBe(brl(240));
  });
  it("preserva contas sem movimentações e saldos negativos", () => {
    const table = accountReportTable("saldos", [{ ...summaries[0]!, anterior: 0, entradas: 0, saidas: 25, transferOut: 0 }], []);
    expect(table.rows[0]?.[6]).toBe(brl(-25));
    expect(accountReportTable("movimentacao", summaries, []).kpis[2]?.value).toBe(brl(350));
  });
  it("lê até página vazia mesmo com páginas menores que 50", async () => {
    const offsets: number[] = [];
    const result = await allAccountRows(async (offset) => { offsets.push(offset); return [1, 2, 3, 4, 5].slice(offset, offset + 2); });
    expect(result).toEqual([1, 2, 3, 4, 5]);
    expect(offsets).toEqual([0, 2, 4, 5]);
  });
  it("uma falha no meio da leitura impede exportar dados incompletos", async () => {
    await expect(allAccountRows(async (offset) => { if (offset) throw new Error("falha"); return [1]; })).rejects.toThrow("falha");
  });
});