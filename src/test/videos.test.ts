import { describe, expect, it } from "vitest";
import { groupVideos, videoEmbed, videoOrientation } from "@/lib/videos";

describe("videoEmbed", () => {
  it("aceita links do YouTube em vários formatos", () => {
    for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"])
      expect(videoEmbed(u)?.src).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
  });
  it("aceita Vimeo e arquivo mp4", () => {
    expect(videoEmbed("https://vimeo.com/123456")?.src).toBe("https://player.vimeo.com/video/123456");
    expect(videoEmbed("https://vimeo.com/123456/abcdef1234")?.src).toBe("https://player.vimeo.com/video/123456?h=abcdef1234");
    expect(videoEmbed("https://site.com/a.mp4")?.kind).toBe("file");
  });
  it("recusa link inválido", () => expect(videoEmbed("https://google.com")).toBeNull());
});

describe("videoOrientation", () => {
  it("aceita vertical e assume horizontal como padrão", () => {
    expect(videoOrientation("vertical")).toBe("vertical");
    expect(videoOrientation("horizontal")).toBe("horizontal");
    expect(videoOrientation(undefined)).toBe("horizontal");
    expect(videoOrientation("outro")).toBe("horizontal");
  });
});

describe("groupVideos", () => {
  it("agrupa por módulo na ordem dos módulos e da ordem de exibição", () => {
    const v = (id: string, category: string, sort_order: number) => ({ id, title: id, description: "", category, url: "", duration: "", sort_order, active: true });
    const g = groupVideos([v("b", "Entregas", 2), v("c", "Cadastros", 1), v("a", "Entregas", 1)]);
    expect(g.map(([c, l]) => [c, l.map((x) => x.id)])).toEqual([["Cadastros", ["c"]], ["Entregas", ["a", "b"]]]);
  });
});
