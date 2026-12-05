import { describe, expect, it } from "vitest";
import { fitWithin } from "@/lib/image-resize";

describe("fitWithin", () => {
  it("reduz mantendo proporção", () => expect(fitWithin(4000, 2000)).toEqual({ width: 800, height: 400 }));
  it("retrato", () => expect(fitWithin(1000, 3000)).toEqual({ width: 267, height: 800 }));
  it("não amplia imagens pequenas", () => expect(fitWithin(300, 200)).toEqual({ width: 300, height: 200 }));
});
