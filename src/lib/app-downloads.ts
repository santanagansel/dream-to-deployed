import { unzipSync } from "fflate";
import type { Database } from "@/integrations/supabase/types";

export type AppDownload = Database["public"]["Tables"]["app_downloads"]["Row"];
export const APK_MAX_BYTES = 50 * 1024 * 1024;
export function validateApk(name: string, size: number, bytes: Uint8Array) {
  if (!name.toLowerCase().endsWith(".apk")) throw new Error("Selecione um arquivo .apk.");
  if (size <= 0 || size > APK_MAX_BYTES) throw new Error("O APK deve ter até 50 MB e não pode estar vazio.");
  try {
    const files = unzipSync(bytes, { filter: (entry) => entry.name === "AndroidManifest.xml" && entry.originalSize <= 2 * 1024 * 1024 });
    if (!files["AndroidManifest.xml"]?.length) throw new Error("manifest");
  } catch { throw new Error("Arquivo inválido: não foi encontrado um pacote Android (APK)."); }
}
export const apkSize = (size: number) => `${(size / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} MB`;
