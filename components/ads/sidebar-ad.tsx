"use client";

import { useAdSense, useIsDesktop } from "@/hooks/use-adsense";
import { useRef } from "react";
import { AdContainer, AdSkeleton } from "./ad-components";

type Props = {
  position?: "left" | "right";
  adClient?: string;
  adSlot?: string;
};

function SidebarAdUnit({
  position = "left",
  adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    "ca-pub-8566989289200896",
  adSlot = "5446812182",
}: Props) {
  const insRef = useRef<HTMLModElement>(null);

  const { isLoading, hasError, isUnfilled } = useAdSense(
    {
      adClient,
      adSlot,
    },
    insRef
  );

  if (hasError || isUnfilled) {
    return null;
  }

  return (
    <div
      key={"sidebar-ad-" + position}
      className={`
        fixed top-14 z-10
        transition-all duration-300 ease-in-out
        ${position === "left" ? "left-2" : "right-2"}
      `}
      style={{
        width: "160px",
        height: "calc(100vh - 56px)",
      }}
    >
      <div className="sticky top-4 h-fit max-h-[600px] overflow-hidden">
        <AdContainer className="w-full" label={`사이드바 광고 (${position})`}>
          <div className="relative w-[160px] h-[600px]">
            {isLoading && (
              <AdSkeleton
                width="w-full"
                height="h-[600px]"
                className="rounded-lg border border-gray-200 absolute inset-0 pointer-events-none"
              />
            )}
            <ins
              ref={insRef}
              className="adsbygoogle rounded-lg border border-gray-100"
              style={{ display: "inline-block", width: "160px", height: "600px" }}
              data-ad-client={adClient}
              data-ad-slot={adSlot}
            ></ins>
          </div>
        </AdContainer>
      </div>
    </div>
  );
}

export default function SidebarAd(props: Props) {
  const isDesktop = useIsDesktop(1024);
  if (!isDesktop) {
    return null;
  }
  return <SidebarAdUnit {...props} />;
}
