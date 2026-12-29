"use client";

/**
 * Adapted from HeroUI v3.2.7 (7cb1642606c6f96f424dad78a961ccf45436be72).
 * Copyright HeroUI contributors. Licensed under Apache-2.0.
 * https://github.com/heroui-inc/heroui/blob/v3.2.7/packages/react/src/utils/use-overlay-exit-hold.ts
 * SY INC change: internal overlay-only hook that returns props to spread.
 */

import type {Ref} from "react";

import {useObjectRef} from "@react-aria/utils";
import {useLayoutEffect, useState} from "react";
import {flushSync} from "react-dom";

type ExitHoldProps<T extends HTMLElement> = {
  defaultOpen?: boolean;
  isExiting?: boolean;
  isOpen?: boolean;
  ref?: Ref<T>;
};

type ExitHoldOptions = {
  /** Close immediately when false. Tooltip warmup uses this. */
  enabled?: boolean;
  /** Called when the hold starts, before the exit animation is observed. Must be stable. */
  prepare?: (element: HTMLElement) => void;
};

/** The overlay and its exiting parts, e.g. a modal backdrop and its container. */
const exitingElements = (element: HTMLElement) => [
  element,
  ...element.querySelectorAll<HTMLElement>('[data-exiting="true"]'),
];

const hasExitAnimation = (element: HTMLElement) =>
  exitingElements(element).some(
    (node) => !["", "none"].includes(getComputedStyle(node).animationName),
  );

const runningExitAnimations = (element: HTMLElement) =>
  exitingElements(element)
    .flatMap((node) => node.getAnimations?.() ?? [])
    .filter((animation) => animation instanceof CSSAnimation && animation.playState === "running");

/**
 * Props to spread onto a React Aria overlay (after the caller's own props) so it stays
 * mounted, and its finished parts stay hidden, until the longest exit animation is done.
 */
export const useOverlayExitHoldProps = <T extends HTMLElement>(
  props: ExitHoldProps<T>,
  state: {isOpen: boolean} | null,
  {enabled = true, prepare}: ExitHoldOptions = {},
) => {
  // Same choice as React Aria: local open props win over the trigger state.
  const isOpen = props.isOpen ?? (props.defaultOpen == null ? state?.isOpen : undefined);
  const ref = useObjectRef(props.ref);
  const [isHeld, setIsHeld] = useState(isOpen === true);

  if (isOpen ? !isHeld : isHeld && !enabled) setIsHeld(isOpen === true);

  const isExiting = isHeld && isOpen === false && enabled;

  useLayoutEffect(() => {
    const element = ref.current;

    if (!isExiting || !element) return;

    prepare?.(element);

    // Reduced motion and jsdom: nothing to wait for.
    if (!hasExitAnimation(element)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- only the committed DOM can tell
      setIsHeld(false);

      return;
    }

    let cancelled = false;
    let frame = 0;
    const release = () => {
      // Unmount before the next paint.
      if (!cancelled) flushSync(() => setIsHeld(false));
    };
    const waitFor = (animations: Animation[]) => {
      // Keep the last frame: fill mode `none` would show an early finisher again.
      for (const animation of animations) animation.effect?.updateTiming({fill: "forwards"});
      void Promise.allSettled(animations.map((animation) => animation.finished)).then(release);
    };
    const current = runningExitAnimations(element);

    // Some WebKit versions report a new CSS animation one frame late.
    if (current.length > 0) waitFor(current);
    else frame = requestAnimationFrame(() => waitFor(runningExitAnimations(element)));

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [isExiting, prepare, ref]);

  return {isExiting: isExiting || props.isExiting, ref};
};
