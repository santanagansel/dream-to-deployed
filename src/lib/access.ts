export type AccessState = "master" | "pending" | "blocked" | "expired" | "active";

export interface AccessInput {
  isMaster: boolean;
  status: "pending" | "approved" | "blocked";
  expiresAt: string | null; // YYYY-MM-DD, last valid day
}

/** today as YYYY-MM-DD */
export function computeAccess(p: AccessInput, today: string): AccessState {
  if (p.isMaster) return "master";
  if (p.status === "pending") return "pending";
  if (p.status === "blocked") return "blocked";
  if (!p.expiresAt || p.expiresAt < today) return "expired";
  return "active";
}

export function todayISO(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y ?? 2000, (m ?? 1) - 1 + months, d ?? 1);
  return todayISO(dt);
}
