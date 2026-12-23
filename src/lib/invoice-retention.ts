export type RetentionMode = "percent" | "amount";

/** Same cent rounding and limits as pay_invoice_with_retention. */
export function invoiceRetention(total: number, mode: RetentionMode, input: string) {
  const value = input.trim() === "" ? 0 : Number(input.replace(",", "."));
  const amount = Math.round((mode === "percent" ? total * value / 100 : value) * 100 + 1e-8) / 100;
  let error = "";
  if (!Number.isFinite(value) || value < 0) error = "Informe uma retenção válida, maior ou igual a zero.";
  else if (mode === "percent" && value >= 100) error = "O percentual deve ser menor que 100%.";
  else if (amount > 0 && amount >= total) error = "A retenção deve ser menor que o valor da fatura.";
  return { value, amount: error ? 0 : amount, net: error ? total : Math.round((total - amount) * 100) / 100, error };
}