import { describe, expect, it } from "vitest";
import { downloadLink } from "@/lib/app-downloads";

describe("application download links", () => {
  it("accepts a Google Drive sharing link, ignoring spaces around it", () => {
    expect(downloadLink("  https://drive.google.com/file/d/abc123/view?usp=sharing \n")).toBe("https://drive.google.com/file/d/abc123/view?usp=sharing");
  });
  it("rejects an empty link", () => {
    expect(() => downloadLink("   ")).toThrow("Cole o link");
  });
  it("rejects text that is not an address", () => {
    expect(() => downloadLink("drive do aplicativo")).toThrow("Link inválido");
  });
  it("rejects links that are not https", () => {
    expect(() => downloadLink("http://drive.google.com/file/d/abc123")).toThrow("https://");
    expect(() => downloadLink("javascript:alert(1)")).toThrow("https://");
  });
});
