import { describe, expect, it } from "vitest";
import { bonusExpiry, dueWarning, monthSummary, renewExpiry, subStatus } from "@/lib/subscriptions";

const t = "2026-12-04";
describe("assinaturas", () => {
  it("bônus em cliente vencido conta 3 dias a partir de hoje", () =>
    expect(bonusExpiry({ status: "approved", expires_at: "2026-12-01" }, t)).toBe("2026-12-07"));
  it("bônus em cadastro novo dá 3 dias de teste", () =>
    expect(bonusExpiry({ status: "pending", expires_at: null }, t)).toBe("2026-12-07"));
  it("bônus em cliente ativo soma 3 dias ao vencimento", () =>
    expect(bonusExpiry({ status: "approved", expires_at: "2026-12-30" }, t)).toBe("2027-01-02"));
  it("renovação de vencido começa hoje", () =>
    expect(renewExpiry({ status: "approved", expires_at: "2026-11-20" }, t)).toBe("2027-01-04"));
  it("renovação de ativo soma 1 mês ao vencimento", () =>
    expect(renewExpiry({ status: "approved", expires_at: "2026-12-10" }, t)).toBe("2027-01-10"));
  it("aviso aparece quando faltam 3 dias", () => expect(dueWarning("active", "2026-12-07", t)).toBe(3));
  it("aviso não aparece com 4 dias", () => expect(dueWarning("active", "2026-12-08", t)).toBeNull());
  it("aviso no dia do vencimento", () => expect(dueWarning("active", t, t)).toBe(0));
  it("status vencendo em breve", () => expect(subStatus({ status: "approved", expires_at: "2026-12-06" }, t)).toBe("due_soon"));
  it("resumo do mês", () => {
    const s = monthSummary([
      { id: "a", status: "approved", expires_at: "2026-12-01", monthly_fee: 100 },
      { id: "b", status: "approved", expires_at: "2026-12-20", monthly_fee: 80 },
      { id: "c", status: "blocked", expires_at: null, monthly_fee: 50 },
    ], [{ customer_id: "b", amount: 80, paid_at: "2026-12-02" }, { customer_id: "a", amount: 100, paid_at: "2026-11-01" }], "2026-12", t);
    expect(s).toEqual({ previsto: 180, recebido: 80, atraso: 100, aReceber: 80 });
  });
});
