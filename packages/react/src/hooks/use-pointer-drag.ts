"use client";

import type {PointerEvent} from "react";

import {useRef} from "react";

// px of movement before a press becomes a drag, so taps don't nudge the element.
const DRAG_THRESHOLD = 8;
// ms without movement after which a held pointer no longer counts as moving.
const HOLD_TIME = 100;

type DragEvent = PointerEvent<HTMLElement>;

interface PointerDragOptions {
  isVertical?: boolean;
  onStart: (event: DragEvent) => void;
  onMove: (event: DragEvent, offset: number) => void;
  /** `velocity` is in px per ms; `isCancelled` when the browser took the gesture over. */
  onEnd: (event: DragEvent, drag: {isCancelled: boolean; offset: number; velocity: number}) => void;
}

/** Tracks one primary-button drag along an axis on the element the handlers are spread on. */
export const usePointerDrag = ({isVertical, onEnd, onMove, onStart}: PointerDragOptions) => {
  const drag = useRef<{
    isDragging: boolean;
    last: number;
    lastTime: number;
    pointerId: number;
    start: number;
    velocity: number;
  } | null>(null);
  const position = (event: DragEvent) => (isVertical ? event.clientY : event.clientX);

  const end = (event: DragEvent, isCancelled: boolean) => {
    const state = drag.current;

    if (state?.pointerId !== event.pointerId) return;
    drag.current = null;
    if (!state.isDragging) return;
    onEnd(event, {
      isCancelled,
      offset: state.last - state.start,
      velocity: event.timeStamp - state.lastTime > HOLD_TIME ? 0 : state.velocity,
    });
  };

  return {
    onLostPointerCapture: (event: DragEvent) => {
      // On touch, moving capture from the pressed child fires this on that child first.
      if (event.target === event.currentTarget) end(event, true);
    },
    onPointerCancel: (event: DragEvent) => end(event, true),
    onPointerDown: (event: DragEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      const start = position(event);

      drag.current = {
        isDragging: false,
        last: start,
        lastTime: event.timeStamp,
        pointerId: event.pointerId,
        start,
        velocity: 0,
      };
    },
    onPointerMove: (event: DragEvent) => {
      const state = drag.current;

      if (state?.pointerId !== event.pointerId) return;
      // Released outside the element before capture began, so its pointerup never reached us.
      if (!(event.buttons & 1)) return end(event, true);

      const current = position(event);
      const elapsed = event.timeStamp - state.lastTime;

      if (elapsed > 0) state.velocity = (current - state.last) / elapsed;
      state.last = current;
      state.lastTime = event.timeStamp;

      if (!state.isDragging) {
        if (Math.abs(current - state.start) < DRAG_THRESHOLD) return;
        state.isDragging = true;
        // Only now: capturing on pointerdown would take the click away from links inside.
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Synthetic pointers have nothing to capture.
        }
        onStart(event);
      }
      onMove(event, current - state.start);
    },
    onPointerUp: (event: DragEvent) => end(event, false),
  };
};
