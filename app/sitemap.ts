import { createClient } from "@/utils/supabase/server";
import { MetadataRoute } from "next";

async function getSlugs() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profile").select("slug");
  if (error) {
    console.error(error);
    return [];
  }
  return data.map((character) => character.slug);
}

async function getIdsAndSlugs() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("character")
    .select("id, profile_id, profile:profile_id(slug)");
  if (error) {
    console.error(error);
    return [];
  }
  return data.flatMap(
    (data: {
      id: string;
      profile_id: string;
      profile: { slug: string }[] | { slug: string } | null;
    }) => {
      const profile = Array.isArray(data.profile)
        ? data.profile[0]
        : data.profile;
      // 프로필이 없으면 URL을 만들 수 없으므로 사이트맵에서 제외
      if (!profile?.slug) return [];
      return [
        {
          id: data.id,
          slug: profile.slug,
        },
      ];
    }
  );
}

async function getBlogArticlesIds() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("articles").select("id");
  if (error) {
    console.error(error);
    return [];
  }
  return data.map((article) => article.id);
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getSlugs();
  const idsAndSlugs = await getIdsAndSlugs();
  const blogArticleIds = await getBlogArticlesIds();

  // 정적 경로
  const staticRoutes = [
    "/",
    "/about",
    "/guideline",
    "/privacy",
    "/terms",
    "/signin",
  ];

  // 동적 경로 예시
  const dynamicRoutes = [
    ...slugs.map((slug) => ({
      url: `${baseUrl}/u/${slug}`,
      lastModified: new Date(),
    })),
    ...idsAndSlugs.map(({ id, slug }) => ({
      url: `${baseUrl}/u/${slug}/${id}`,
      lastModified: new Date(),
    })),
    ...blogArticleIds.map((id) => ({
      url: `${baseUrl}/blog/${id}`,
      lastModified: new Date(),
    })),
  ];

  // 정적 경로 객체로 변환
  const staticRouteObjects = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  return [...staticRouteObjects, ...dynamicRoutes];
}
