"use client";

import { useAdSense } from "@/hooks/use-adsense";
import { useRef } from "react";

export default function HeaderAd() {
  const insRef = useRef<HTMLModElement>(null);
  const adClient =
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-8566989289200896";

  useAdSense(
    {
      adClient,
      adSlot: "3734400914",
    },
    insRef
  );

  return (
    <div
      className="mx-auto w-full flex justify-center items-center overflow-hidden"
      style={{ height: "50px" }}
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        data-ad-client={adClient}
        data-ad-slot="3734400914"
        style={{ display: "inline-block", width: "320px", height: "50px" }}
      ></ins>
    </div>
  );
}
