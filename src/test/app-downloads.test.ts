import { describe, expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { validateApk } from "@/lib/app-downloads";

describe("APK uploads", () => {
  const apk = zipSync({ "AndroidManifest.xml": strToU8("manifest-fixture") });
  it("accepts Android packages with the APK extension", () => {
    expect(() => validateApk("impressora.apk", apk.length, apk)).not.toThrow();
  });
  it("rejects non-APK extensions", () => {
    expect(() => validateApk("impressora.exe", apk.length, apk)).toThrow(".apk");
  });
  it("rejects arbitrary files renamed to APK", () => {
    const bytes = strToU8("not an Android package");
    expect(() => validateApk("impressora.apk", bytes.length, bytes)).toThrow("inválido");
  });
  it("rejects ZIP files without an Android manifest", () => {
    const zip = zipSync({ "readme.txt": strToU8("hello") });
    expect(() => validateApk("impressora.apk", zip.length, zip)).toThrow("inválido");
  });
});