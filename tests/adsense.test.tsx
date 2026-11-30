// @vitest-environment jsdom
import MorePageResultAd from "@/components/ads/more-result-ad";
import { useAdSense, validateAdSenseConfig } from "@/hooks/use-adsense";
import { act, cleanup, render, renderHook } from "@testing-library/react";
import React, { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function setElementWidth(el: HTMLElement, width: number) {
  Object.defineProperty(el, "offsetWidth", {
    configurable: true,
    value: width,
  });
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    width,
    height: width > 0 ? 160 : 0,
    top: 0,
    left: 0,
    bottom: width > 0 ? 160 : 0,
    right: width,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

describe("useAdSense & Ad components", () => {
  beforeEach(() => {
    (window as any).adsbygoogle = [];
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete (window as any).adsbygoogle;
  });

  it("validates AdSense configuration fields", () => {
    expect(
      validateAdSenseConfig({
        adClient: "ca-pub-8566989289200896",
        adSlot: "8926557427",
      })
    ).toEqual({ isValid: true });

    expect(
      validateAdSenseConfig({ adClient: "", adSlot: "8926557427" }).isValid
    ).toBe(false);

    expect(
      validateAdSenseConfig({
        adClient: "ca-pub-8566989289200896",
        adSlot: "",
      }).isValid
    ).toBe(false);

    expect(
      validateAdSenseConfig({
        adClient: "pub-1234",
        adSlot: "8926557427",
      }).isValid
    ).toBe(false);
  });

  it("keeps MorePageResultAd <ins> mounted after loading finishes", async () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 360,
      height: 160,
      top: 0,
      left: 0,
      bottom: 160,
      right: 360,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const { container } = render(
      <MorePageResultAd
        adClient="ca-pub-8566989289200896"
        adSlot="8926557427"
      />
    );

    expect((window as any).adsbygoogle).toHaveLength(1);
    const insBefore = container.querySelector("ins.adsbygoogle") as HTMLElement;
    expect(insBefore).not.toBeNull();
    expect(insBefore.style.display).toBe("block");

    // Advance past fallback loading timer so isLoading becomes false
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });

    const insAfter = container.querySelector("ins.adsbygoogle") as HTMLElement;
    expect(insAfter).not.toBeNull();
    expect(insAfter.style.display).toBe("block");
    expect((window as any).adsbygoogle).toHaveLength(1);
  });

  it("does not push again if <ins> already has data-adsbygoogle-status='done'", () => {
    const insEl = document.createElement("ins");
    insEl.setAttribute("data-adsbygoogle-status", "done");
    setElementWidth(insEl, 320);

    const { result } = renderHook(() => {
      const ref = useRef<HTMLElement>(insEl);
      return useAdSense(
        { adClient: "ca-pub-8566989289200896", adSlot: "5446812182" },
        ref
      );
    });

    expect((window as any).adsbygoogle).toHaveLength(0);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isVisible).toBe(true);
    expect(result.current.hasError).toBe(false);
  });

  it("does not push and does not mark error when container width is 0", () => {
    const insEl = document.createElement("ins");
    setElementWidth(insEl, 0);

    const { result } = renderHook(() => {
      const ref = useRef<HTMLElement>(insEl);
      return useAdSense(
        { adClient: "ca-pub-8566989289200896", adSlot: "5446812182" },
        ref
      );
    });

    expect((window as any).adsbygoogle).toHaveLength(0);
    expect(result.current.hasError).toBe(false);
  });
});
