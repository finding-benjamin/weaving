"use client";

import { useAdSense } from "@/hooks/use-adsense";
import { useRef } from "react";
import { AdContainer, AdSkeleton } from "./ad-components";

type Props = {
  adClient?: string;
  adSlot?: string;
};

export default function MorePageResultAd({
  adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    "ca-pub-8566989289200896",
  adSlot = "8926557427",
}: Props) {
  const insRef = useRef<HTMLModElement>(null);

  const { isLoading, hasError, isUnfilled } = useAdSense(
    {
      adClient,
      adSlot,
      adFormat: "auto",
      fullWidthResponsive: true,
    },
    insRef
  );

  if (hasError || isUnfilled) {
    return null;
  }

  return (
    <div
      className="w-full max-w-md mx-auto mb-6 min-h-[160px]"
      key="more-page-result-ad"
    >
      <AdContainer className="w-full" label="결과 페이지 광고">
        <div className="relative w-full min-h-[160px]">
          {isLoading && (
            <AdSkeleton
              height="h-40"
              className="rounded-lg absolute inset-0 pointer-events-none"
            />
          )}
          <ins
            ref={insRef}
            className="adsbygoogle w-full min-h-[160px] rounded-lg"
            style={{ display: "block" }}
            data-ad-client={adClient}
            data-ad-slot={adSlot}
            data-ad-format="auto"
            data-full-width-responsive="true"
          ></ins>
        </div>
      </AdContainer>
    </div>
  );
}
