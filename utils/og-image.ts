import { readFile } from "fs/promises";
import type { ImageResponse } from "next/og";
import path from "path";
import sharp from "sharp";

const PRETENDARD_EXTRABOLD_URL =
  "https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/public/static/Pretendard-ExtraBold.otf";
const FETCH_TIMEOUT_MS = 10000;
const DEFAULT_CACHE_MAX_AGE = 43200;

let cachedFont: ArrayBuffer | null = null;
let cachedBackgroundDataUrl: string | null = null;

/**
 * Lazily fetches and caches the Pretendard ExtraBold font buffer.
 */
export async function loadPretendardFont(): Promise<ArrayBuffer> {
  if (cachedFont) {
    return cachedFont;
  }

  const res = await fetch(PRETENDARD_EXTRABOLD_URL, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Failed to load Pretendard font: ${res.status}`);
  }

  const fontBuffer = await res.arrayBuffer();
  cachedFont = fontBuffer;
  return fontBuffer;
}

/**
 * Loads the OG background PNG from disk (with base URL fallback) as a PNG data URL.
 */
export async function loadOgBackgroundDataUrl(): Promise<string> {
  if (cachedBackgroundDataUrl) {
    return cachedBackgroundDataUrl;
  }

  let bgBuffer: Buffer;
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "assets",
      "images",
      "og",
      "without-logo.png"
    );
    bgBuffer = await readFile(filePath);
  } catch {
    const fallbackUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/assets/images/og/without-logo.png`;
    const res = await fetch(fallbackUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`Failed to load OG background image: ${res.status}`);
    }
    bgBuffer = Buffer.from(await res.arrayBuffer());
  }

  const dataUrl = `data:image/png;base64,${bgBuffer.toString("base64")}`;
  cachedBackgroundDataUrl = dataUrl;
  return dataUrl;
}

/**
 * Fetches an external thumbnail and normalizes it to a 180x180 PNG data URL for Satori.
 */
export async function fetchThumbnailAsPngDataUrl(
  url: string
): Promise<string | null> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    return null;
  }

  const inputBuffer = Buffer.from(await res.arrayBuffer());
  const pngBuffer = await sharp(inputBuffer)
    .resize(180, 180, { fit: "cover" })
    .png({ quality: 85 })
    .toBuffer();

  return `data:image/png;base64,${pngBuffer.toString("base64")}`;
}

/**
 * Materializes an ImageResponse into a non-empty PNG Response so errors are caught before headers flush.
 */
export async function materializeOgImageResponse(
  imageResponse: ImageResponse,
  cacheMaxAge: number = DEFAULT_CACHE_MAX_AGE
): Promise<Response> {
  const pngBuffer = await imageResponse.arrayBuffer();
  if (pngBuffer.byteLength === 0) {
    throw new Error("Generated empty OG image");
  }

  return new Response(pngBuffer, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": `public, max-age=${cacheMaxAge}, s-maxage=${cacheMaxAge}, stale-while-revalidate=${cacheMaxAge}`,
      "CDN-Cache-Control": `public, max-age=${cacheMaxAge}`,
    },
  });
}
