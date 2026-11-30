"use client";

import { AdContainer, AdSkeleton } from "@/components/ads/ad-components";
import { useAdSense } from "@/hooks/use-adsense";
import { useRef } from "react";

export default function MoreListAd() {
  const insRef = useRef<HTMLModElement>(null);
  const adClient =
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-8566989289200896";

  const { isLoading, hasError, isUnfilled } = useAdSense(
    {
      adClient,
      adSlot: "7399964203",
      adFormat: "fluid",
      adLayoutKey: "+1w+rx+1+2-3",
      fullWidthResponsive: true,
    },
    insRef
  );

  if (hasError || isUnfilled) {
    return null;
  }

  return (
    <article
      key="more-page-ad"
      className="more-list-item min-h-[170px] h-full p-0 hidden lg:block"
    >
      <AdContainer className="w-full h-full" label="더보기 페이지 광고">
        <div className="relative h-full w-full min-h-[170px]">
          {isLoading && (
            <AdSkeleton
              height="lg:w-full h-40 lg:h-48 w-full"
              className="rounded-lg absolute inset-0 pointer-events-none"
            />
          )}
          <ins
            ref={insRef}
            className="adsbygoogle w-full h-full rounded-lg"
            style={{ display: "block" }}
            data-ad-client={adClient}
            data-ad-slot="7399964203"
            data-ad-format="fluid"
            data-full-width-responsive="true"
            data-ad-layout-key="+1w+rx+1+2-3"
          ></ins>
        </div>
      </AdContainer>
    </article>
  );
}
