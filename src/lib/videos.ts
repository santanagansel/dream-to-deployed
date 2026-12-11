export const VIDEO_CATEGORIES = ["Primeiros Passos", "Cadastros", "Entregas", "Histórico", "Estoque", "Financeiro", "Relatórios", "Portal da Escola", "Equipe"] as const;
export type VideoOrientation = "horizontal" | "vertical";

export type TutorialVideo = {
  id: string; title: string; description: string; category: string; url: string;
  duration: string; sort_order: number; active: boolean; orientation?: VideoOrientation;
};

export const videoOrientation = (o?: string | null): VideoOrientation => (o === "vertical" ? "vertical" : "horizontal");

/** Converte links do YouTube, Vimeo ou arquivo direto em endereço de player. */
export function videoEmbed(url: string): { kind: "youtube" | "vimeo" | "file"; src: string; thumb: string | null } | null {
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (yt) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`, thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-f0-9]+))?/i);
  if (vm) return { kind: "vimeo", src: `https://player.vimeo.com/video/${vm[1]}${vm[2] ? `?h=${vm[2]}` : ""}`, thumb: null };
  if (/^https?:\/\/.+\.(mp4|webm|ogg)(\?.*)?$/i.test(u)) return { kind: "file", src: u, thumb: null };
  return null;
}

export function groupVideos(list: TutorialVideo[]) {
  const sorted = [...list].sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
  const map = new Map<string, TutorialVideo[]>();
  for (const v of sorted) map.set(v.category, [...(map.get(v.category) ?? []), v]);
  return [...map.entries()].sort((a, b) => {
    const ia = VIDEO_CATEGORIES.indexOf(a[0] as never), ib = VIDEO_CATEGORIES.indexOf(b[0] as never);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}
