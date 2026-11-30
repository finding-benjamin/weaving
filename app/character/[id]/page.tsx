import { fetchCharacter } from "@/app/(with-ui)/u/[slug]/[id]/actions";
import { fetchProfileById } from "@/app/(with-ui)/u/[slug]/actions";
import { notFound, redirect } from "next/navigation";

export default async function RedirectCharacterPage({
  params,
}: {
  params: { id: string };
}) {
  // 경로 파라미터는 문자열이므로, 잘못된 값이 조회로 내려가지 않게 먼저 거릅니다
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  const character = await fetchCharacter(id);

  if (!character) {
    notFound();
  }

  const profile = await fetchProfileById(character.profile_id);

  if (!profile?.data?.slug) {
    notFound();
  }

  redirect(`/u/${profile.data.slug}/${character.id}`); // Redirect to the character page
}
