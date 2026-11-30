"use client";

import { useAdSense } from "@/hooks/use-adsense";
import { useRef } from "react";
import { AdContainer, AdSkeleton } from "./ad-components";

type Props = {
  adClient?: string;
  adSlot?: string;
};

export default function MorePageItemAd({
  adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    "ca-pub-8566989289200896",
  adSlot = "2408029349",
}: Props) {
  const insRef = useRef<HTMLModElement>(null);

  const { isLoading, hasError, isUnfilled } = useAdSense(
    {
      adClient,
      adSlot,
      adLayout: "in-article",
      adFormat: "fluid",
    },
    insRef
  );

  if (hasError || isUnfilled) {
    return null;
  }

  return (
    <div
      className="w-full mt-10 mb-20 px-4 min-h-[120px]"
      key="more-page-item-ad"
    >
      <AdContainer className="max-w-2xl mx-auto" label="아이템 광고">
        <div className="relative w-full min-h-[120px]">
          {isLoading && (
            <AdSkeleton
              height="h-32 sm:h-40"
              className="rounded-lg absolute inset-0 pointer-events-none"
            />
          )}
          <ins
            ref={insRef}
            className="adsbygoogle w-full min-h-[120px] rounded-lg"
            style={{ display: "block", textAlign: "center" }}
            data-ad-layout="in-article"
            data-ad-format="fluid"
            data-ad-client={adClient}
            data-ad-slot={adSlot}
          ></ins>
        </div>
      </AdContainer>
    </div>
  );
}
