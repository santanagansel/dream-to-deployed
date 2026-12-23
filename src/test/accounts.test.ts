import { describe, expect, it } from "vitest";
import { accountClosing, transferError } from "@/lib/accounts";
import { cashTotals } from "@/lib/financeiro";
describe("contas financeiras", () => {
  it("soma saldo inicial, entradas e saídas", () => expect(accountClosing(100, 80, 30, 0, 0)).toBe(150));
  it("depósito tira do dinheiro e entra no banco sem mudar total", () => {
    const cash = accountClosing(100, 0, 0, 0, 40);
    const bank = accountClosing(200, 0, 0, 40, 0);
    expect([cash, bank, cash + bank]).toEqual([60, 240, 300]);
  });
  it("transferência não entra como receita nem despesa", () => expect(cashTotals([{ kind: "transferencia", amount: 50 }])).toEqual({ entradas: 0, saidas: 0, saldo: 0 }));
  it("rejeita transferência para a própria conta", () => expect(transferError("cash", "cash", 20)).toBeTruthy());
  it("exige duas contas", () => expect(transferError("cash", "", 20)).toBeTruthy());
  it("rejeita valor zero, negativo, infinito e fracionado além de centavos", () => {
    for (const value of [0, -5, Infinity, NaN, 1.001]) expect(transferError("cash", "bank", value)).toBeTruthy();
  });
  it("aceita centavos", () => expect(transferError("cash", "bank", 12.34)).toBe(""));
});
