import SidebarAd from "@/components/ads/sidebar-ad";
import { createClient } from "@/utils/supabase/server";
import { NavigationSignOut } from "./@navigation/components/navigation";
import HeaderAd from "./components/header-ad";
import ScrollContainer from "./components/scroll-container";

export default async function UILayout({
  children,
  header,
  navigation,
  params,
}: Readonly<{
  children: React.ReactNode;
  header: React.ReactNode;
  navigation: React.ReactNode;
  params: { slug: string; id: string };
}>) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const userId = data?.user?.id;
  return (
    <div className="layout flex flex-col !h-full min-h-full max-h-full pt-14 relative">
      {header}
      <ScrollContainer>
        <HeaderAd />
        {children}
        {/* Desktop sidebar ads */}
        <SidebarAd position="left" key="left" />
        <SidebarAd position="right" key="right" />
      </ScrollContainer>
      {userId ? navigation : <NavigationSignOut />}
    </div>
  );
}
