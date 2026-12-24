import type { MediaFit } from "./media-display";

export type { MediaFit };

export interface ImageDimensions {
  width: number;
  height: number;
}

function u16be(b: Uint8Array, i: number): number {
  return (b[i] ?? 0) * 256 + (b[i + 1] ?? 0);
}
function u16le(b: Uint8Array, i: number): number {
  return (b[i] ?? 0) + (b[i + 1] ?? 0) * 256;
}
function u24le(b: Uint8Array, i: number): number {
  return (b[i] ?? 0) + (b[i + 1] ?? 0) * 256 + (b[i + 2] ?? 0) * 65536;
}
function u32be(b: Uint8Array, i: number): number {
  return (
    ((b[i] ?? 0) * 16777216 + (b[i + 1] ?? 0) * 65536 + (b[i + 2] ?? 0) * 256 + (b[i + 3] ?? 0)) >>>
    0
  );
}
function ascii(b: Uint8Array, i: number, n: number): string {
  let out = "";
  for (let k = 0; k < n; k += 1) out += String.fromCharCode(b[i + k] ?? 0);
  return out;
}
function valid(w: number, h: number): ImageDimensions | null {
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0
    ? { width: Math.round(w), height: Math.round(h) }
    : null;
}

function parsePng(b: Uint8Array): ImageDimensions | null {
  if (b.length < 24) return null;
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!sig.every((v, i) => b[i] === v)) return null;
  return valid(u32be(b, 16), u32be(b, 20));
}

function parseJpeg(b: Uint8Array): ImageDimensions | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let p = 2;
  while (p + 3 < b.length) {
    if (b[p] !== 0xff) {
      p += 1;
      continue;
    }
    let marker = b[p + 1] ?? 0;
    while (marker === 0xff && p + 2 < b.length) {
      p += 1;
      marker = b[p + 1] ?? 0;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      p += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null;
    if (p + 3 >= b.length) return null;
    const len = u16be(b, p + 2);
    if (len < 2) return null;
    const isSof =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (p + 8 >= b.length) return null;
      const height = u16be(b, p + 5);
      const width = u16be(b, p + 7);
      return valid(width, height);
    }
    p += 2 + len;
  }
  return null;
}

function parseGif(b: Uint8Array): ImageDimensions | null {
  if (b.length < 10) return null;
  const head = ascii(b, 0, 6);
  if (head !== "GIF87a" && head !== "GIF89a") return null;
  return valid(u16le(b, 6), u16le(b, 8));
}

function parseWebp(b: Uint8Array): ImageDimensions | null {
  if (b.length < 30) return null;
  if (ascii(b, 0, 4) !== "RIFF" || ascii(b, 8, 4) !== "WEBP") return null;
  const chunk = ascii(b, 12, 4);
  if (chunk === "VP8 ") {
    if (!(b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a)) return null;
    return valid(u16le(b, 26) & 0x3fff, u16le(b, 28) & 0x3fff);
  }
  if (chunk === "VP8L") {
    if (b[20] !== 0x2f) return null;
    const b0 = b[21] ?? 0;
    const b1 = b[22] ?? 0;
    const b2 = b[23] ?? 0;
    const b3 = b[24] ?? 0;
    const width = 1 + (((b1 & 0x3f) << 8) | b0);
    const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    return valid(width, height);
  }
  if (chunk === "VP8X") {
    return valid(1 + u24le(b, 24), 1 + u24le(b, 27));
  }
  return null;
}

function parseSvg(b: Uint8Array): ImageDimensions | null {
  let text = "";
  const limit = Math.min(b.length, 8192);
  for (let i = 0; i < limit; i += 1) text += String.fromCharCode(b[i] ?? 0);
  if (!/<svg[\s>]/i.test(text)) return null;
  const viewBox = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(
    text,
  );
  if (viewBox) {
    const dims = valid(Number(viewBox[1]), Number(viewBox[2]));
    if (dims) return dims;
  }
  const w = /\bwidth\s*=\s*["']\s*([\d.]+)(px)?\s*["']/i.exec(text);
  const h = /\bheight\s*=\s*["']\s*([\d.]+)(px)?\s*["']/i.exec(text);
  if (w && h) return valid(Number(w[1]), Number(h[1]));
  return null;
}

/** Reads pixel dimensions from image bytes without processing or changing the file. */
export function imageDimensionsFromBuffer(
  input: ArrayBuffer | Uint8Array,
  mimeType = "",
): ImageDimensions | null {
  const b = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (b.length < 10) return null;
  const mime = mimeType.toLowerCase();
  if (mime.includes("png")) return parsePng(b);
  if (mime.includes("jpeg") || mime.includes("jpg")) return parseJpeg(b);
  if (mime.includes("gif")) return parseGif(b);
  if (mime.includes("webp")) return parseWebp(b);
  if (mime.includes("svg")) return parseSvg(b);
  return parsePng(b) ?? parseJpeg(b) ?? parseGif(b) ?? parseWebp(b) ?? parseSvg(b);
}
