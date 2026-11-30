"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// 요소가 실제 렌더링 폭을 가지는지 확인
export function hasValidSize(element: HTMLElement | null): boolean {
  if (!element) return false;
  return element.getBoundingClientRect().width > 0 || element.offsetWidth > 0;
}

// AdSense 환경 설정 확인
export function validateAdSenseConfig(config: AdConfig): {
  isValid: boolean;
  error?: string;
} {
  if (!config.adClient) {
    return {
      isValid: false,
      error: "AdSense Client ID가 설정되지 않았습니다.",
    };
  }

  if (!config.adSlot) {
    return { isValid: false, error: "AdSense Slot ID가 설정되지 않았습니다." };
  }

  // Client ID 형식 검증 (ca-pub-로 시작해야 함)
  if (!config.adClient.startsWith("ca-pub-")) {
    return {
      isValid: false,
      error: "AdSense Client ID 형식이 올바르지 않습니다.",
    };
  }

  return { isValid: true };
}

export interface AdConfig {
  adClient?: string;
  adSlot?: string;
  adFormat?: string;
  adLayout?: string;
  adLayoutKey?: string;
  fullWidthResponsive?: boolean;
}

export function useIsDesktop(minWidth: number = 1024): boolean {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mql = window.matchMedia(`(min-width: ${minWidth}px)`);
    setIsDesktop(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [minWidth]);

  return isDesktop;
}

const FALLBACK_LOADING_CLEAR_MS = 2500;

export function useAdSense(
  config: AdConfig,
  insRef?: React.RefObject<HTMLElement>
) {
  const adClient = config.adClient;
  const adSlot = config.adSlot;

  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isUnfilled, setIsUnfilled] = useState(false);
  const pushedRef = useRef(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const configValidation = useMemo(
    () => validateAdSenseConfig({ adClient, adSlot }),
    [adClient, adSlot]
  );

  const syncStatusFromElement = useCallback((el: HTMLElement) => {
    const adStatus = el.getAttribute("data-ad-status");
    const pushStatus =
      el.getAttribute("data-adsbygoogle-status") || el.dataset?.adsbygoogleStatus;

    if (adStatus === "unfilled") {
      setIsUnfilled(true);
      setIsVisible(false);
      setIsLoading(false);
      return true;
    }

    if (adStatus === "filled" || pushStatus === "done") {
      setIsUnfilled(false);
      setIsVisible(true);
      setIsLoading(false);
      return true;
    }

    return false;
  }, []);

  const tryPush = useCallback((): boolean => {
    if (!configValidation.isValid) {
      console.warn(
        "AdSense: Invalid configuration -",
        configValidation.error
      );
      setHasError(true);
      setIsLoading(false);
      return true;
    }

    const el = insRef?.current ?? null;
    if (insRef && !el) {
      return false;
    }

    if (el) {
      const existingStatus =
        el.getAttribute("data-adsbygoogle-status") ||
        el.dataset?.adsbygoogleStatus;
      if (existingStatus) {
        pushedRef.current = true;
        if (!syncStatusFromElement(el)) {
          setIsLoading(false);
          setIsVisible(true);
        }
        return true;
      }

      if (!hasValidSize(el)) {
        return false;
      }
    }

    if (pushedRef.current) {
      return true;
    }

    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
      fallbackTimerRef.current = setTimeout(() => {
        setIsLoading(false);
      }, FALLBACK_LOADING_CLEAR_MS);
    } catch (e) {
      console.error("Adsense push error:", e);
      setIsLoading(false);
    }

    return true;
  }, [configValidation.error, configValidation.isValid, insRef, syncStatusFromElement]);

  useEffect(() => {
    if (typeof window === "undefined") {
      setHasError(true);
      setIsLoading(false);
      return;
    }

    if (!configValidation.isValid) {
      setHasError(true);
      setIsLoading(false);
      return;
    }

    const el = insRef?.current ?? null;
    let mutationObserver: MutationObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;

    if (el && typeof MutationObserver !== "undefined") {
      mutationObserver = new MutationObserver(() => {
        syncStatusFromElement(el);
      });
      mutationObserver.observe(el, {
        attributes: true,
        attributeFilter: ["data-adsbygoogle-status", "data-ad-status"],
      });
    }

    const pushed = tryPush();

    if (!pushed && el && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (tryPush()) {
          resizeObserver?.disconnect();
        }
      });
      resizeObserver.observe(el);
      if (el.parentElement) {
        resizeObserver.observe(el.parentElement);
      }
    }

    return () => {
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
  }, [configValidation.isValid, insRef, syncStatusFromElement, tryPush]);

  const retryAd = useCallback(() => {
    setHasError(false);
    setIsUnfilled(false);
    setIsLoading(true);
    const el = insRef?.current ?? null;
    const existingStatus =
      el?.getAttribute("data-adsbygoogle-status") ||
      el?.dataset?.adsbygoogleStatus;
    if (!existingStatus) {
      pushedRef.current = false;
    }
    tryPush();
  }, [insRef, tryPush]);

  return {
    isLoading,
    hasError,
    isVisible,
    isUnfilled,
    retryAd,
  };
}
