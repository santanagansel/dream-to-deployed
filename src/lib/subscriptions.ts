import { addMonths, todayISO } from "@/lib/access";
import { monthBounds } from "@/lib/financeiro";

export const BONUS_DAYS = 3;
export const WARN_DAYS = 3;

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return todayISO(new Date(y, m - 1, d + days));
}

/** Dias corridos de `today` até `expires` (0 = vence hoje, negativo = vencido). */
export function daysLeft(expires: string, today: string): number {
  const p = (s: string) => { const [y, m, d] = s.split("-").map(Number) as [number, number, number]; return Date.UTC(y, m - 1, d); };
  return Math.round((p(expires) - p(today)) / 86400000);
}

type Sub = { status: "pending" | "approved" | "blocked"; expires_at: string | null };
const stillValid = (s: Sub, today: string) => s.status === "approved" && !!s.expires_at && s.expires_at >= today;

/** Bônus/teste: soma 3 dias ao vencimento se ainda válido; senão conta 3 dias a partir de hoje. */
export const bonusExpiry = (s: Sub, today: string) => addDays(stillValid(s, today) ? s.expires_at! : today, BONUS_DAYS);
/** Renovação mensal: +1 mês a partir do vencimento se ainda válido; senão a partir de hoje. */
export const renewExpiry = (s: Sub, today: string) => addMonths(stillValid(s, today) ? s.expires_at! : today, 1);

export type SubStatus = "pending" | "blocked" | "expired" | "due_soon" | "active";
export function subStatus(s: Sub, today: string): SubStatus {
  if (s.status === "pending") return "pending";
  if (s.status === "blocked") return "blocked";
  if (!s.expires_at || s.expires_at < today) return "expired";
  return daysLeft(s.expires_at, today) <= WARN_DAYS ? "due_soon" : "active";
}

/** Dias restantes para mostrar o aviso ao usuário (0..3), ou null quando não há aviso. */
export function dueWarning(access: string | null, expires: string | null, today: string): number | null {
  if (access !== "active" || !expires) return null;
  const n = daysLeft(expires, today);
  return n >= 0 && n <= WARN_DAYS ? n : null;
}

export type Customer = Sub & { id: string; monthly_fee: number };
export type Payment = { customer_id: string; amount: number; paid_at: string };

/** Resumo do mês: previsto (clientes aprovados), recebido no mês, em atraso e a receber. */
export function monthSummary(customers: Customer[], payments: Payment[], ym: string, today: string) {
  const { start, end } = monthBounds(ym);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const billable = customers.filter((c) => c.status === "approved");
  const previsto = r2(billable.reduce((a, c) => a + Number(c.monthly_fee), 0));
  const recebido = r2(payments.filter((p) => p.paid_at >= start && p.paid_at <= end).reduce((a, p) => a + Number(p.amount), 0));
  const atraso = r2(billable.filter((c) => !c.expires_at || c.expires_at < today).reduce((a, c) => a + Number(c.monthly_fee), 0));
  const aReceber = r2(billable.filter((c) => c.expires_at && c.expires_at >= today && c.expires_at <= end).reduce((a, c) => a + Number(c.monthly_fee), 0));
  return { previsto, recebido, atraso, aReceber };
}

export function chargeMessage(o: { name: string; fee: number; expires: string | null; pix: string; company: string }) {
  const fee = `R$ ${Number(o.fee).toFixed(2).replace(".", ",")}`;
  const venc = o.expires ? o.expires.split("-").reverse().join("/") : "—";
  return [`Olá, ${o.name}! Tudo bem?`, "",
    `Lembrete da mensalidade do *HortaNet*${o.company ? ` (${o.company})` : ""}.`,
    `Valor: *${fee}*`, `Vencimento: *${venc}*`,
    ...(o.pix ? ["", `Chave Pix: *${o.pix}*`] : []), "", "Após o pagamento, envie o comprovante por aqui. Obrigado!"].join("\n");
}
