"use server";

import sharp from "sharp";

function createPipeline(buffer: Buffer, maxSize?: number): sharp.Sharp {
  let pipeline = sharp(buffer).rotate();
  if (maxSize) {
    pipeline = pipeline.resize({
      width: maxSize,
      height: maxSize,
      fit: "inside",
      withoutEnlargement: true,
    });
  }
  return pipeline;
}

/**
 * 버퍼를 압축된 PNG로 변환하는 함수 (서버 전용)
 */
export async function pngBuffer(
  buffer: Buffer,
  maxSize?: number
): Promise<Buffer> {
  return await createPipeline(buffer, maxSize)
    .png({ palette: true, quality: 80, compressionLevel: 9 })
    .toBuffer();
}

/**
 * 버퍼를 WebP로 변환하는 함수 (서버 전용)
 */
export async function webpBuffer(
  buffer: Buffer,
  maxSize?: number
): Promise<Buffer> {
  return await createPipeline(buffer, maxSize).webp({ quality: 82 }).toBuffer();
}
