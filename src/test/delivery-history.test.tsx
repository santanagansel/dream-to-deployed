import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Historico } from "@/components/historico";
import { deleteDelivery, filterDeliveries, type HistoryDelivery } from "@/lib/delivery-history";

const mocks = vi.hoisted(() => ({ from: vi.fn(), single: vi.fn(), eq: vi.fn(), receipt: vi.fn(), success: vi.fn(), error: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock("@/hooks/use-brand", () => ({ useBrand: () => ({ brand: { company_name: "Empresa Teste", whatsapp_enabled: false }, logoUrl: null, loading: false }) }));
vi.mock("@/components/comprovante", () => ({ ComprovanteModal: (props: unknown) => { mocks.receipt(props); return null; } }));

const row: HistoryDelivery = {
  id: "delivery-a", order_number: 516, delivery_date: "2026-11-30", school_id: "school-a", school_name: "Escola A", total: 90.81,
  schools: { whatsapp: "65999999999", cnpj: "00.177.303/0001-84", city: "Jaciara" },
  delivery_items: [{ product_name: "Alface Lisa", quantity: 3, unit_price: 30.27, subtotal: 90.81, unit: "KG" }],
};
const other: HistoryDelivery = { ...row, id: "delivery-b", order_number: 517, school_id: "school-b", school_name: "Escola B", delivery_date: "2026-11-23" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.single.mockResolvedValue({ data: { id: row.id }, error: null });
  const deletion = { eq: mocks.eq, select: vi.fn().mockReturnThis(), single: mocks.single };
  mocks.eq.mockReturnValue(deletion);
  const read = {
    order: vi.fn().mockReturnThis(),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [row, other], error: null }).then(resolve),
  };
  mocks.from.mockReturnValue({ select: vi.fn().mockReturnValue(read), delete: vi.fn().mockReturnValue(deletion) });
});
afterEach(cleanup);

describe("Delivery history", () => {
  it("filters by school and inclusive date boundaries", () => {
    expect(filterDeliveries([row, other], "2026-11-30", "2026-11-30", "school-a")).toEqual([row]);
    expect(filterDeliveries([row, other], "2026-12-01", "", "")).toEqual([]);
    expect(filterDeliveries([row, other], "", "", "school-b")).toEqual([other]);
  });

  it("opens the stored receipt without deleting the delivery", async () => {
    render(<Historico />);
    fireEvent.click(await screen.findByRole("button", { name: "Reimprimir entrega 516" }));
    expect(mocks.receipt).toHaveBeenCalledWith(expect.objectContaining({
      r: { order_number: 516, date: "2026-11-30", school: "Escola A", school_cnpj: "00.177.303/0001-84", school_city: "Jaciara",
        items: [{ product_name: "Alface Lisa", quantity: 3, unit_price: 30.27, unit: "KG" }] }, waUrl: null,
    }));
    expect(mocks.eq).not.toHaveBeenCalled();
  });

  it("does not delete until confirmed and cancellation preserves the record", async () => {
    render(<Historico />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir entrega 516" }));
    expect(mocks.eq).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(mocks.eq).not.toHaveBeenCalled();
    expect(screen.getByRole("article", { name: "Entrega 516 — Escola A" })).toBeInTheDocument();
  });

  it("confirmation removes only the selected delivery", async () => {
    render(<Historico />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir entrega 516" }));
    fireEvent.click(screen.getByRole("button", { name: /^Excluir entrega$/ }));
    await waitFor(() => expect(screen.queryByRole("article", { name: "Entrega 516 — Escola A" })).not.toBeInTheDocument());
    expect(mocks.eq).toHaveBeenCalledWith("id", "delivery-a");
    expect(screen.getByRole("article", { name: "Entrega 517 — Escola B" })).toBeInTheDocument();
  });

  it("a failed deletion preserves the record and reports failure", async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: "failure" } });
    render(<Historico />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir entrega 516" }));
    fireEvent.click(screen.getByRole("button", { name: /^Excluir entrega$/ }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("article", { name: "Entrega 516 — Escola A" })).toBeInTheDocument();
    expect(mocks.success).not.toHaveBeenCalled();
  });

  it("does not report success when no owned row was deleted", async () => {
    mocks.single.mockResolvedValue({ data: null, error: null });
    await expect(deleteDelivery("another-owner-id")).rejects.toThrow();
  });
});