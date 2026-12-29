"use client";

import type {CSSProperties, ComponentPropsWithRef, ReactNode, TransitionEvent} from "react";

import {useState} from "react";

const NUMERALS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** Bounds the DOM when changes come faster than a roll can end. */
const MAX_GLYPHS = 20;
/** Browsers misplace glyphs very far from the origin, so a wheel is replaced long before that. */
const MAX_POSITION = 1000;

const toDigit = (slot: number) => ((slot % 10) + 10) % 10;

/** The glyphs from one slot to another, both included. Slot 12 holds a 2. */
const glyphsBetween = (start: number, end: number) =>
  Array.from({length: Math.abs(end - start) + 1}, (_, index) => {
    const slot = start + Math.sign(end - start) * index;

    return {digit: toDigit(slot), slot};
  });

interface RollingDigitProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  children?: (digit: number) => ReactNode;
  /** 0 to 9. */
  digit: number;
  numerals?: readonly string[];
  /** Position among the digits that appear together; staggers the first roll. */
  order?: number;
  /** Digits to roll through when it first appears. */
  steps?: number;
  /** Roll through the digits between, higher (1) or lower (-1). Omit to go straight to the new one. */
  trend?: 1 | -1;
}

function RollingDigit({
  children,
  digit,
  numerals = NUMERALS,
  order = 0,
  steps = 0,
  trend,
  ...props
}: RollingDigitProps) {
  // The last glyph is the current one. Slots keep counting past 9 so the wheel never spins back.
  const [wheel, setWheel] = useState(() => ({
    from: digit - steps,
    glyphs: glyphsBetween(digit - steps, digit),
    key: 0,
    order,
  }));
  const current = wheel.glyphs.at(-1)!;

  if (current.digit !== digit) {
    const isWorn = Math.abs(current.slot) > MAX_POSITION;
    const start = isWorn ? current.digit : current.slot;
    const end = trend ? start + trend * toDigit((digit - current.digit) * trend) : start + 1;
    const rolled = trend
      ? glyphsBetween(start, end)
      : [
          {digit: current.digit, slot: start},
          {digit, slot: end},
        ];
    const kept = isWorn
      ? []
      : wheel.glyphs.filter(({slot}) => rolled.every((glyph) => glyph.slot !== slot));

    setWheel({
      from: isWorn ? start : end,
      glyphs: [...kept, ...rolled].slice(-MAX_GLYPHS),
      key: isWorn ? wheel.key + 1 : wheel.key,
      order: 0,
    });
  }

  const settle = ({currentTarget}: TransitionEvent<HTMLSpanElement>) => {
    // The digit can change just as a roll ends; the next roll still needs the outgoing glyphs.
    if (currentTarget.getAnimations().length) return;

    setWheel(({glyphs, ...rest}) => ({
      ...rest,
      from: glyphs.at(-1)!.slot,
      glyphs: glyphs.slice(-1),
    }));
  };

  return (
    <span aria-hidden="true" {...props}>
      <span className="rolling-number__character">
        {children ? children(digit) : numerals[digit]}
      </span>
      <span
        key={wheel.key}
        className="rolling-number__wheel"
        style={
          {
            "--rolling-number-from": wheel.from,
            "--rolling-number-order": wheel.order,
            "--rolling-number-position": current.slot,
          } as CSSProperties
        }
        onTransitionEnd={settle}
      >
        {wheel.glyphs.map((glyph) => (
          <span
            key={glyph.slot}
            className="rolling-number__glyph"
            data-glyph={children ? undefined : numerals[glyph.digit]}
            style={{"--rolling-number-slot": glyph.slot} as CSSProperties}
          >
            {children?.(glyph.digit)}
          </span>
        ))}
      </span>
    </span>
  );
}

export {NUMERALS, RollingDigit};
