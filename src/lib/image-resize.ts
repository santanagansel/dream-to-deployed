/** Logo sizing rule: longest side at most this many pixels. */
export const LOGO_MAX_SIZE = 800;

/** Target dimensions keeping aspect ratio; never upscales. */
export function fitWithin(w: number, h: number, max = LOGO_MAX_SIZE): { width: number; height: number } {
  if (w <= 0 || h <= 0) return { width: 0, height: 0 };
  const s = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}

/** Resize and compress an image file in the browser. PNG keeps transparency (stays PNG unless large), JPEG for opaque photos. */
export async function resizeLogo(file: File): Promise<Blob> {
  if (file.type === "image/svg+xml") return file;
  const bitmap = await createImageBitmap(file);
  const resized = Math.max(bitmap.width, bitmap.height) > LOGO_MAX_SIZE;
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) { bitmap.close(); return file; }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const transparent = file.type === "image/png" || file.type === "image/webp" || file.type === "image/gif";
  const type = transparent ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.9));
  if (!blob) return file;
  return resized || blob.size < file.size ? blob : file;
}
