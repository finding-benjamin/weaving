import { pngBuffer, webpBuffer } from "@/utils/image.server";
import { readFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

describe("image.server optimization", () => {
  it("resizes and palette-compresses PNGs within maxSize", async () => {
    const jpgPath = path.resolve(
      process.cwd(),
      "public/assets/images/og/with-logo.jpg"
    );
    const input = await readFile(jpgPath);
    const rawPng = await sharp(input).resize(512, 512, { fit: "inside" }).png().toBuffer();

    const optimized = await pngBuffer(input, 512);
    const meta = await sharp(optimized).metadata();

    expect(meta.format).toBe("png");
    expect(meta.width).toBeLessThanOrEqual(512);
    expect(meta.height).toBeLessThanOrEqual(512);
    expect(optimized.length).toBeLessThan(rawPng.length);
  });

  it("preserves alpha transparency in palette-compressed PNGs", async () => {
    const alphaPng = await sharp({
      create: {
        width: 512,
        height: 512,
        channels: 4,
        background: { r: 100, g: 150, b: 255, alpha: 0.5 },
      },
    })
      .png()
      .toBuffer();

    const optimized = await pngBuffer(alphaPng, 512);
    const meta = await sharp(optimized).metadata();

    expect(meta.format).toBe("png");
    expect(meta.hasAlpha).toBe(true);
  });

  it("resizes large images to 1600px WebP without enlarging small ones", async () => {
    const largePng = await sharp({
      create: {
        width: 2400,
        height: 1800,
        channels: 3,
        background: { r: 20, g: 40, b: 80 },
      },
    })
      .png()
      .toBuffer();

    const optimizedLarge = await webpBuffer(largePng, 1600);
    const largeMeta = await sharp(optimizedLarge).metadata();
    expect(largeMeta.format).toBe("webp");
    expect(largeMeta.width).toBe(1600);
    expect(largeMeta.height).toBe(1200);

    const smallPng = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 3,
        background: { r: 20, g: 40, b: 80 },
      },
    })
      .png()
      .toBuffer();

    const optimizedSmall = await webpBuffer(smallPng, 1600);
    const smallMeta = await sharp(optimizedSmall).metadata();
    expect(smallMeta.format).toBe("webp");
    expect(smallMeta.width).toBe(200);
    expect(smallMeta.height).toBe(200);
  });
});
