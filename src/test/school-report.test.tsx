import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SchoolReport } from "@/components/school-report";
import { emptyBrand } from "@/hooks/use-brand";
import type { ReportDoc } from "@/lib/report-pdf";

const mocks = vi.hoisted(() => ({ build: vi.fn(), deliver: vi.fn() }));
vi.mock("@/lib/report-pdf", () => ({ buildReportPdf: mocks.build, reportFileName: () => "relatorio.pdf" }));
vi.mock("@/lib/invoice-pdf", () => ({ deliverFile: mocks.deliver }));
const doc: ReportDoc = { title: "Relatório de Entregas", filters: "Escola: Escola Teste", kpis: [], head: ["Pedido", "Valor"], align: ["left", "right"], rows: [["#00015", "R$ 90,00"]] };
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("Conferência do relatório escolar", () => {
  it("não gera nem compartilha automaticamente ao abrir, só após ação da pessoa", async () => {
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    mocks.build.mockResolvedValue(blob);
    render(<SchoolReport doc={doc} brand={emptyBrand} logoUrl={null} onClose={() => {}} />);
    expect(screen.getByRole("dialog", { name: doc.title })).toBeVisible();
    expect(mocks.build).not.toHaveBeenCalled();
    expect(mocks.deliver).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Baixar / Compartilhar PDF" }));
    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledWith(blob, "relatorio.pdf"));
  });
});