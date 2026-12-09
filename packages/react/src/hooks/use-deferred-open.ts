"use client";

import {useEffect, useState} from "react";

/**
 * Follows `isOpen`, but turns on two animation frames late. React Aria locks scroll and marks
 * outside content inert in the same commit that opens a popover, and iOS Safari can drop a
 * transition started in that commit (a trigger chevron then snaps instead of rotating).
 * The first render returns `isOpen` as is, so SSR and `defaultOpen` output still match.
 */
export const useDeferredOpen = (isOpen: boolean) => {
  const [deferredOpen, setDeferredOpen] = useState(isOpen);

  useEffect(() => {
    if (!isOpen) return;

    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setDeferredOpen(true));
    });

    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
      // Reset on close so the next open is deferred again.
      setDeferredOpen(false);
    };
  }, [isOpen]);

  // Closing is not deferred.
  return isOpen && deferredOpen;
};
