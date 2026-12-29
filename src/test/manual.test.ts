import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MANUAL } from "@/data/manual";

describe("manual em PDF", () => {
  it("toda tela citada no manual tem a foto salva em public/manual", () => {
    const telas = MANUAL.flatMap((s) => s.topicos).flatMap((t) => (t.tela ? [t.tela] : []));
    expect(telas.length).toBeGreaterThan(15);
    expect(telas.filter((t) => !existsSync(`public/manual/${t}.jpg`))).toEqual([]);
  });

  it("arquivo pronto Manual-HortaNet.pdf existe e é um PDF válido", () => {
    const pdfPath = "public/downloads/Manual-HortaNet.pdf";
    expect(existsSync(pdfPath)).toBe(true);
    const buf = readFileSync(pdfPath);
    expect(buf.length).toBeGreaterThan(100_000);
    expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
