export type PortalInvoice = { status: string; total: number };
export type InvoiceFilter = "todas" | "aberto" | "pagas";

export const isPaid = (i: PortalInvoice) => i.status === "pago";

/** Uses item links, never the deprecated delivery header, and keeps the complete receipt. */
export function invoiceDeliveries<T extends { items: { invoice_id: string | null }[] }>(deliveries: T[], invoiceId: string): T[] {
  return deliveries.filter((d) => d.items.some((i) => i.invoice_id === invoiceId));
}

export function filterInvoices<T extends PortalInvoice>(list: T[], f: InvoiceFilter): T[] {
  return f === "todas" ? list : list.filter((i) => (f === "pagas" ? isPaid(i) : !isPaid(i)));
}

export function portalSummary(deliveries: { total: number }[], invoices: PortalInvoice[]) {
  const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;
  return {
    deliveries: deliveries.length,
    delivered: sum(deliveries.map((d) => d.total)),
    open: sum(invoices.filter((i) => !isPaid(i)).map((i) => i.total)),
    paid: sum(invoices.filter(isPaid).map((i) => i.total)),
  };
}
