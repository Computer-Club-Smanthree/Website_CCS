/**
 * Shared image display rules. Some public card frames use 16:9, but media assets
 * may serve different destinations. Files are never modified: each content
 * entry stores how its linked media fills its own frame.
 */
export type MediaFit = "cover" | "contain";

export const DEFAULT_MEDIA_FIT: MediaFit = "cover";
export const DEFAULT_MEDIA_POS = 50;

/** Audited public card frame: 16:9 video ratio. */
export const RECOMMENDED_FRAME = {
  width: 1280,
  height: 720,
  ratioLabel: "16:9",
  ratio: 16 / 9,
} as const;

export function normalizeMediaFit(value: unknown): MediaFit {
  return value === "contain" ? "contain" : "cover";
}

export function clampPercent(value: unknown, fallback = DEFAULT_MEDIA_POS): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** Inline style for a linked media image inside its content frame. */
export function mediaObjectStyle(
  fit?: unknown,
  posX?: unknown,
  posY?: unknown,
): { objectFit: MediaFit; objectPosition: string } {
  return {
    objectFit: normalizeMediaFit(fit),
    objectPosition: `${clampPercent(posX)}% ${clampPercent(posY)}%`,
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

/** Simple ratio label such as "16:9" or "4:3". */
export function aspectRatioLabel(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return "";
  const g = gcd(width, height);
  return `${Math.round(width / g)}:${Math.round(height / g)}`;
}

/** Technical, aspect-ratio-agnostic quality warnings; never blocks upload. */
export function mediaQualityWarnings(input: {
  kind?: string;
  mimeType?: string;
  width?: number;
  height?: number;
}): string[] {
  const isImage =
    input.kind === "image" ||
    input.kind === "ccs-logo" ||
    input.kind === "tool-logo" ||
    (input.mimeType ?? "").startsWith("image/");
  if (!isImage) return [];
  const width = Number(input.width ?? 0);
  const height = Number(input.height ?? 0);
  if (width <= 0 || height <= 0) return [];
  const warnings: string[] = [];
  const pixelCount = width * height;
  const recommendedPixelCount = RECOMMENDED_FRAME.width * RECOMMENDED_FRAME.height;
  if (pixelCount < recommendedPixelCount) {
    warnings.push(
      `Resolusi total ${pixelCount.toLocaleString("id-ID")} piksel di bawah acuan umum ${recommendedPixelCount.toLocaleString("id-ID")} piksel; periksa kecukupannya pada frame tujuan.`,
    );
  }
  return warnings;
}
