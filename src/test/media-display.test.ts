import { describe, expect, it } from "vitest";

import { imageDimensionsFromBuffer } from "@/lib/image-meta";
import {
  aspectRatioLabel,
  clampPercent,
  mediaObjectStyle,
  mediaQualityWarnings,
  normalizeMediaFit,
} from "@/lib/media-display";

function png(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(24);
  buf.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  const view = new DataView(buf.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return buf;
}

describe("image metadata reader", () => {
  it("reads PNG dimensions from the header", () => {
    expect(imageDimensionsFromBuffer(png(1280, 720), "image/png")).toEqual({
      width: 1280,
      height: 720,
    });
  });

  it("reads JPEG SOF dimensions", () => {
    const buf = new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0xd0, 0x05, 0x00, 0x00, 0x00,
    ]);
    expect(imageDimensionsFromBuffer(buf, "image/jpeg")).toEqual({ width: 1280, height: 720 });
  });

  it("reads GIF and WebP dimensions", () => {
    const gif = new Uint8Array(10);
    gif.set([71, 73, 70, 56, 57, 97], 0);
    gif[6] = 0x40;
    gif[7] = 0x01;
    gif[8] = 0xc8;
    gif[9] = 0x00;
    expect(imageDimensionsFromBuffer(gif, "image/gif")).toEqual({ width: 320, height: 200 });

    const webp = new Uint8Array(30);
    const write = (offset: number, text: string) => {
      for (let i = 0; i < text.length; i += 1) webp[offset + i] = text.charCodeAt(i);
    };
    write(0, "RIFF");
    write(8, "WEBP");
    write(12, "VP8X");
    // width - 1 = 1279 = 0x4FF, height - 1 = 719 = 0x2CF
    webp[24] = 0xff;
    webp[25] = 0x04;
    webp[27] = 0xcf;
    webp[28] = 0x02;
    expect(imageDimensionsFromBuffer(webp, "image/webp")).toEqual({ width: 1280, height: 720 });
  });

  it("reads SVG viewBox dimensions and ignores unknown data", () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"></svg>',
    );
    expect(imageDimensionsFromBuffer(svg, "image/svg+xml")).toEqual({ width: 640, height: 360 });
    expect(imageDimensionsFromBuffer(new Uint8Array([1, 2, 3, 4]), "image/png")).toBeNull();
  });
});

describe("media display helpers", () => {
  it("normalizes fit and clamps focal positions", () => {
    expect(normalizeMediaFit("contain")).toBe("contain");
    expect(normalizeMediaFit("unknown")).toBe("cover");
    expect(clampPercent(140)).toBe(100);
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent("not-a-number")).toBe(50);
  });

  it("builds object-fit and object-position styles", () => {
    expect(mediaObjectStyle("contain", 25, 75)).toEqual({
      objectFit: "contain",
      objectPosition: "25% 75%",
    });
    expect(mediaObjectStyle(undefined, undefined, undefined)).toEqual({
      objectFit: "cover",
      objectPosition: "50% 50%",
    });
  });

  it("labels source ratios without enforcing a universal display ratio", () => {
    expect(aspectRatioLabel(1280, 720)).toBe("16:9");
    expect(aspectRatioLabel(675, 1200)).toBe("9:16");
    expect(mediaQualityWarnings({ kind: "image", width: 1280, height: 720 })).toEqual([]);
    expect(mediaQualityWarnings({ kind: "image", width: 720, height: 1308 })).toEqual([]);
    const small = mediaQualityWarnings({ kind: "image", width: 640, height: 480 });
    expect(small).toHaveLength(1);
    expect(small[0]).toContain("piksel");
    expect(small.join(" ")).not.toContain("16:9");
    expect(mediaQualityWarnings({ kind: "video", width: 0, height: 0 })).toEqual([]);
  });
});
