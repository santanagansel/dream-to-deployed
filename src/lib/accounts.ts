export type Account = { id: string; name: string; kind: string; bank: string; opening_balance: number; opening_date: string; is_default: boolean };
export function transferError(source: string, destination: string, amount: number) {
  if (!source || !destination) return "Escolha as duas contas.";
  if (source === destination) return "Escolha contas diferentes.";
  if (!Number.isFinite(amount) || amount <= 0 || Math.abs(Math.round(amount * 100) - amount * 100) > 0.000001) return "Informe um valor positivo com até duas casas decimais.";
  return "";
}
export function accountClosing(opening: number, entradas: number, saidas: number, transferIn: number, transferOut: number) {
  return Math.round((opening + entradas - saidas + transferIn - transferOut) * 100) / 100;
}
