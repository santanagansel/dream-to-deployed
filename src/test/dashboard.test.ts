import { describe, expect, it } from "vitest";
import { dailyDeliverySummary } from "@/lib/dashboard";

describe("Resumo das entregas de hoje", () => {
  it("conta apenas entregas da data atual", () => {
    expect(dailyDeliverySummary([
      { delivery_date: "2026-12-04", total: 270 },
      { delivery_date: "2026-12-04", total: "240.00" },
      { delivery_date: "2026-12-03", total: 220 },
      { delivery_date: "2026-12-05", total: 50 },
    ], "2026-12-04")).toEqual({ count: 2, total: 510 });
  });
  it("soma todas as entregas, sem limitar às três recentes", () => {
    expect(dailyDeliverySummary(Array.from({ length: 5 }, () => ({ delivery_date: "2026-12-04", total: 10 })), "2026-12-04"))
      .toEqual({ count: 5, total: 50 });
  });
  it("retorna zero quando não há entregas hoje", () => {
    expect(dailyDeliverySummary([{ delivery_date: "2026-12-03", total: 220 }], "2026-12-04"))
      .toEqual({ count: 0, total: 0 });
  });
});