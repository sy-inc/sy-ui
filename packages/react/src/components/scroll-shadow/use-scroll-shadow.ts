"use client";

import type {ScrollShadowVisibility} from "./scroll-shadow";
import type {RefObject} from "react";

import {useCallback, useEffect, useRef} from "react";

const SCROLL_KEYS = {
  horizontal: ["leftScroll", "rightScroll", "leftRightScroll"],
  vertical: ["topScroll", "bottomScroll", "topBottomScroll"],
} as const;

/** Removes every scroll-state data attribute, on both axes. */
export const clearScrollState = (el: HTMLElement) => {
  for (const key of Object.values(SCROLL_KEYS).flat()) delete el.dataset[key];
};

/** Writes the scroll-state data attributes the scroll-shadow CSS reads. */
export const writeScrollState = (
  el: HTMLElement,
  orientation: "vertical" | "horizontal",
  before: boolean,
  after: boolean,
) => {
  const [start, end, both] = SCROLL_KEYS[orientation];

  if (before && after) {
    el.dataset[both] = "true";
    delete el.dataset[start];
    delete el.dataset[end];
  } else {
    el.dataset[start] = String(before);
    el.dataset[end] = String(after);
    delete el.dataset[both];
  }
};

export interface UseScrollShadowProps {
  containerRef: RefObject<HTMLElement | null>;
  orientation: "vertical" | "horizontal";
  offset?: number;
  visibility?: ScrollShadowVisibility;
  isEnabled?: boolean;
  onVisibilityChange?: (visibility: ScrollShadowVisibility) => void;
}

export const useScrollShadow = (props: UseScrollShadowProps) => {
  const {
    containerRef,
    isEnabled = true,
    offset = 0,
    onVisibilityChange,
    orientation,
    visibility = "auto",
  } = props;

  // Consumers usually pass an inline callback. Reading it through a ref keeps
  // checkOverflow stable, so the scroll listener and ResizeObserver are not
  // torn down and rebuilt on every render.
  const onVisibilityChangeRef = useRef(onVisibilityChange);

  useEffect(() => {
    onVisibilityChangeRef.current = onVisibilityChange;
  }, [onVisibilityChange]);

  // Cache previous state to avoid unnecessary DOM updates
  const prevStateRef = useRef<{
    hasScrollBefore: boolean;
    hasScrollAfter: boolean;
  } | null>(null);

  // Track pending RAF to avoid multiple scheduled updates
  const rafIdRef = useRef<number | null>(null);

  const checkOverflow = useCallback(() => {
    const el = containerRef.current;

    if (!el) return;

    const isVertical = orientation === "vertical";
    const scrollStart = isVertical ? el.scrollTop : Math.abs(el.scrollLeft);
    const scrollSize = isVertical ? el.scrollHeight : el.scrollWidth;
    const clientSize = isVertical ? el.clientHeight : el.clientWidth;

    const hasScrollBefore = scrollStart > offset;
    const hasScrollAfter = scrollStart + clientSize + offset < scrollSize - 1;

    // Skip DOM updates if state hasn't changed
    const prevState = prevStateRef.current;

    if (
      prevState &&
      prevState.hasScrollBefore === hasScrollBefore &&
      prevState.hasScrollAfter === hasScrollAfter
    ) {
      return;
    }

    // Update state cache
    prevStateRef.current = {hasScrollBefore, hasScrollAfter};

    // Cancel previous pending update
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }

    // Batch DOM updates with RAF for better performance
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;

      writeScrollState(el, orientation, hasScrollBefore, hasScrollAfter);

      const [start, end] = isVertical ? (["top", "bottom"] as const) : (["left", "right"] as const);

      onVisibilityChangeRef.current?.(
        hasScrollBefore && hasScrollAfter
          ? "both"
          : hasScrollBefore
            ? start
            : hasScrollAfter
              ? end
              : "none",
      );
    });
  }, [containerRef, orientation, offset]);

  useEffect(() => {
    const el = containerRef.current;

    if (!el || !isEnabled || visibility !== "auto") return;

    // Initial check
    checkOverflow();

    // Use passive listener for better scroll performance
    el.addEventListener("scroll", checkOverflow, {passive: true});

    // Monitor size changes
    const resizeObserver = new ResizeObserver(checkOverflow);

    resizeObserver.observe(el);

    // The observer above only reports the container's own box, so content growing
    // or shrinking inside a fixed-size container fires neither resize nor scroll
    // and would leave the shadows stale. Watch the subtree for the DOM and style
    // changes that cause it. Measuring on every render would also cover this, but
    // it forces a layout read per render and lets an onVisibilityChange handler
    // that shifts the container's own metrics drive an unbounded render loop.
    const mutationObserver = new MutationObserver(checkOverflow);

    mutationObserver.observe(el, {
      attributeFilter: ["class", "style"],
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => {
      el.removeEventListener("scroll", checkOverflow);
      resizeObserver.disconnect();
      mutationObserver.disconnect();

      // Cancel pending RAF and cleanup cache
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      prevStateRef.current = null;
    };
  }, [containerRef, visibility, isEnabled, checkOverflow]);
};
