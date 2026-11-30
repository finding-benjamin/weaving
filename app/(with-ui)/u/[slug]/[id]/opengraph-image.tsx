/* eslint-disable @next/next/no-img-element */
import { getPublicUrl, isAllowedExternalUrl } from "@/utils/image";
import {
  fetchThumbnailAsPngDataUrl,
  loadOgBackgroundDataUrl,
  loadPretendardFont,
  materializeOgImageResponse,
} from "@/utils/og-image";
import { createClient } from "@supabase/supabase-js";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const contentType = "image/png";

export const alt = "opengraph image";
export const size = {
  width: 600,
  height: 315,
};

// Cache duration in seconds (12 hours)
const CACHE_MAX_AGE = 43200;

export default async function Image({
  params,
}: {
  params: { slug: string; id: string };
}) {
  try {
    const { id } = params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return new Response("Character not found", { status: 404 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data: characterRes, error } = await supabase
      .from("character")
      .select("name, description, thumbnail")
      .eq("id", numericId)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!characterRes) {
      return new Response(`Character not found`, { status: 404 });
    }

    const { name, description, thumbnail } = characterRes;

    if (!thumbnail) {
      return new Response("Thumbnail is required", { status: 400 });
    }

    const convertedTumbnail = getPublicUrl(thumbnail);

    // SSRF mitigation: Only allow thumbnail URLs from approved hosts
    if (
      !convertedTumbnail.startsWith("https://") ||
      !isAllowedExternalUrl(convertedTumbnail)
    ) {
      return new Response("Untrusted thumbnail URL", { status: 400 });
    }

    const [dataUrl, backgroundDataUrl, fontData] = await Promise.all([
      fetchThumbnailAsPngDataUrl(convertedTumbnail),
      loadOgBackgroundDataUrl(),
      loadPretendardFont(),
    ]);

    if (!dataUrl) {
      return new Response("Failed to load thumbnail", { status: 400 });
    }

    const imageResponse = new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "315px",
            width: "600px",
            position: "relative",
            justifyContent: "center",
            alignItems: "center",
            margin: "0",
            padding: "0",
          }}
        >
          <img
            src={backgroundDataUrl}
            alt="without-logo"
            width={600}
            height={315}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              backgroundColor: "#f0f0f0",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: "24px",
              width: "100%",
              height: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                width: "180px",
                height: "180px",
                borderRadius: "100%",
                overflow: "hidden",
              }}
            >
              <img
                src={dataUrl}
                alt={name || ""}
                width={180}
                height={180}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                justifyContent: "center",

                width: "50%",
                padding: "16px",
              }}
            >
              <h1
                style={{
                  fontFamily: "Pretendard-ExtraBold",
                  fontStyle: "normal",
                  fontWeight: 800,
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontSize: "48px",
                  margin: 0,
                  textAlign: "left",
                  color: "transparent",
                  backgroundClip: "text",
                  backgroundImage: "linear-gradient(90deg, #97e6ab, #68e7fa)",
                }}
              >
                {name}
              </h1>
              {description && (
                <p
                  style={{
                    fontSize: "20px",
                    margin: "0 0 0 4px",
                    color: "white",
                  }}
                >
                  {description}
                </p>
              )}
            </div>
          </div>
        </div>
      ),
      {
        width: 600,
        height: 315,
        fonts: [
          {
            name: "Pretendard-ExtraBold",
            data: fontData,
            weight: 800,
            style: "normal",
          },
        ],
      }
    );

    return await materializeOgImageResponse(imageResponse, CACHE_MAX_AGE);
  } catch (e: unknown) {
    console.error("OG image generation error:", e);
    return new Response(`Failed to generate the image`, {
      status: 500,
    });
  }
}
