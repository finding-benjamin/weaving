"use server";

import { ImagePath } from "@/types/image";
import { getPngFileName, getWebPFileName } from "@/utils/image";
import { pngBuffer, webpBuffer } from "@/utils/image.server";
import { createClient } from "@/utils/supabase/server";
import * as Sentry from "@sentry/nextjs";

// Oracle Object Storage 환경 변수 설정
const OCI_WRITE_URL = process.env.OCI_WRITE_URL;
const OCI_READ_URL = process.env.OCI_READ_URL;

if (!OCI_WRITE_URL || !OCI_READ_URL) {
  const err = new Error(
    "Oracle Object Storage 환경 변수가 설정되지 않았습니다."
  );
  Sentry.captureException(err);
  throw err;
}

const THUMBNAIL_MAX_DIMENSION = 512;
const FULL_IMAGE_MAX_DIMENSION = 1600;

function getMaxDimension(imagePath: string): number {
  switch (imagePath) {
    case ImagePath.PROFILE:
    case ImagePath.CHARACTER_THUMBNAIL:
    case ImagePath.UNIVERSE_THUMBNAIL:
      return THUMBNAIL_MAX_DIMENSION;
    case ImagePath.CHARACTER:
    case ImagePath.UNIVERSE:
    default:
      return FULL_IMAGE_MAX_DIMENSION;
  }
}

export async function uploadImageToObjectStorage(
  file: Buffer,
  fileName: string,
  contentType: string = "image/png"
): Promise<{ url: string }> {
  try {
    const writeUrl = `${OCI_WRITE_URL}${fileName}`;

    // PUT 요청 보내기
    const response = await fetch(writeUrl, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
      },
      body: file as unknown as BodyInit,
    });

    if (!response.ok) {
      const responseText = await response.text();
      console.error("업로드 실패:", {
        status: response.status,
        statusText: response.statusText,
        url: writeUrl,
        body: responseText,
      });
      const err = new Error(
        `업로드 실패: ${response.statusText} - ${responseText}`
      );
      Sentry.captureException(err);
      throw err;
    }

    // 읽기용 URL 반환
    const readUrl = `${fileName}`;
    return { url: readUrl };
  } catch (error) {
    console.error("이미지 업로드 중 오류 발생:", error);
    Sentry.captureException(error);
    throw new Error("이미지 업로드에 실패했습니다.");
  }
}

export async function uploadImageOnly(file: FormData, imagePath: string) {
  const image = file.get("image") as File;

  if (!image) {
    throw new Error("No image file provided");
  }

  // 이미지 크기가 0이면 빈 문자열 반환
  if (image.size === 0) {
    return "";
  }

  // 이미지를 최적화
  const maxSize = getMaxDimension(imagePath);
  const pngFile = await pngBuffer(
    Buffer.from(await image.arrayBuffer()),
    maxSize
  );
  const finalFileName = getPngFileName(image.name);
  const fullPath = `${imagePath}/${finalFileName}`;

  const { url } = await uploadImageToObjectStorage(
    Buffer.from(pngFile),
    fullPath,
    "image/png"
  );
  return url;
}

export async function uploadImage(
  image: File,
  characterId: string,
  imagePath: ImagePath = ImagePath.PROFILE,
  useObjectStorage: boolean = false,
  convertToWebp: boolean = false
) {
  // 이미지 크기가 0이면 빈 문자열 반환
  if (image.size === 0) {
    return "";
  }

  // 이미지를 최적화
  const maxSize = getMaxDimension(imagePath);
  const rawBuffer = Buffer.from(await image.arrayBuffer());
  const optimizedBuffer = convertToWebp
    ? await webpBuffer(rawBuffer, maxSize)
    : await pngBuffer(rawBuffer, maxSize);
  const finalFileName = convertToWebp
    ? getWebPFileName(image.name)
    : getPngFileName(image.name);
  const contentType = convertToWebp ? "image/webp" : "image/png";
  const fullPath = `${imagePath}/${characterId}_${finalFileName}`;

  if (useObjectStorage) {
    const { url } = await uploadImageToObjectStorage(
      Buffer.from(optimizedBuffer),
      fullPath,
      contentType
    );
    return url;
  }

  const supabase = await createClient();

  const { data: fileData, error: fileError } = await supabase.storage
    .from("assets")
    .upload(fullPath, optimizedBuffer, { contentType });

  if (fileError) {
    console.error("Supabase 업로드 오류:", fileError);
    Sentry.captureException(fileError);
    throw new Error(fileError.message);
  }

  const { data } = await supabase.storage
    .from("assets")
    .getPublicUrl(fileData.path);

  return data.publicUrl;
}
