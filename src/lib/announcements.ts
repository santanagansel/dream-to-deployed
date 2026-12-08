export type AnnouncementKind = "aviso" | "novidade" | "geral";
export type Announcement = { id: string; title: string; message: string; kind: string; active: boolean; created_at: string };
export const ANNOUNCEMENT_KINDS: [AnnouncementKind, string][] = [["aviso", "Aviso / Manutenção"], ["novidade", "Novidade / Promoção"], ["geral", "Informativo"]];
export const kindLabel = (k: string) => ANNOUNCEMENT_KINDS.find(([v]) => v === k)?.[1] ?? "Informativo";
