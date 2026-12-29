"use client";

import type {RollingNumberVariants} from "@sy-inc/styles";
import type {ComponentPropsWithRef, ReactNode} from "react";

import {rollingNumberVariants} from "@sy-inc/styles";
import {createContext, use, useState} from "react";
import {useNumberFormatter} from "react-aria/useNumberFormatter";

import {composeSlotClassName} from "../../utils/compose";

import {NUMERALS, RollingDigit} from "./rolling-digit";

/* -------------------------------------------------------------------------------------------------
 * Rolling Number Parts
 * -----------------------------------------------------------------------------------------------*/
interface RollingNumberPart {
  type: "digit" | "symbol";
  /** The character as formatted for the locale. */
  value: string;
  /** Where it comes from in `Intl.NumberFormat`: `integer`, `fraction`, `group`, `currency`, ... */
  source: Intl.NumberFormatPart["type"];
}

/** `id` is the place value, so a digit keeps its wheel when the number gets longer. */
type KeyedPart = RollingNumberPart & {id: string; digit: number; order: number};

const toKeyedParts = (parts: Intl.NumberFormatPart[], numerals: readonly string[]) => {
  let place = parts.reduce(
    (count, {type, value}) => count + (type === "integer" ? [...value].length : 0),
    0,
  );
  let order = 0;

  return parts.flatMap(({type: source, value}, index): KeyedPart[] =>
    source === "integer" || source === "fraction"
      ? [...value].map((character) => ({
          digit: numerals.indexOf(character),
          id: `digit-${--place}`,
          order: order++,
          source,
          type: "digit",
          value: character,
        }))
      : [{digit: -1, id: `symbol-${index}`, order, source, type: "symbol", value}],
  );
};

/* -------------------------------------------------------------------------------------------------
 * Rolling Number Context
 * -----------------------------------------------------------------------------------------------*/
interface RollingNumberContextValue {
  numerals: readonly string[];
  part: KeyedPart;
  slots: ReturnType<typeof rollingNumberVariants>;
  steps: number;
  trend: 1 | -1;
}

const RollingNumberContext = createContext<RollingNumberContextValue | null>(null);

const useRollingNumberPart = (name: string) => {
  const context = use(RollingNumberContext);

  if (!context) throw new Error(`RollingNumber.${name} must be rendered inside RollingNumber.Root`);

  return context;
};

/* -------------------------------------------------------------------------------------------------
 * Rolling Number Root
 * -----------------------------------------------------------------------------------------------*/
interface RollingNumberRootProps
  extends Omit<ComponentPropsWithRef<"span">, "children">, RollingNumberVariants {
  value: number;
  /** Passed to `Intl.NumberFormat`; the locale comes from the nearest `I18nProvider`. */
  formatOptions?: Intl.NumberFormatOptions;
  /**
   * Roll into place when the number first appears, not only when it changes.
   * @default false
   */
  animateOnMount?: boolean;
  /**
   * Render each character yourself, with `RollingNumber.Digit` or `RollingNumber.Symbol`.
   * Omit for the default parts.
   */
  children?: (part: RollingNumberPart) => ReactNode;
}

function RollingNumberRoot({
  animateOnMount = false,
  children,
  className,
  formatOptions,
  value,
  variant,
  ...props
}: RollingNumberRootProps) {
  const formatter = useNumberFormatter(formatOptions);
  const numeralFormatter = useNumberFormatter({
    numberingSystem: formatOptions?.numberingSystem,
  });
  const [roll, setRoll] = useState<{changed: boolean; trend: 1 | -1; value: number}>({
    changed: false,
    trend: 1,
    value,
  });

  if (!Object.is(roll.value, value)) {
    // Magnitude, not value: -5 to -6 shows 5 becoming 6.
    setRoll({changed: true, trend: Math.abs(value) < Math.abs(roll.value) ? -1 : 1, value});
  }

  const numerals = NUMERALS.map((_, digit) => numeralFormatter.format(digit));
  const slots = rollingNumberVariants({variant});

  return (
    <span
      {...props}
      className={composeSlotClassName(slots.base, className)}
      data-slot="rolling-number"
    >
      <span className={slots.accessibleText()} data-slot="rolling-number-accessible-text">
        {formatter.format(value)}
      </span>
      {toKeyedParts(formatter.formatToParts(value), numerals).map((part) => {
        // After the first render a new wheel is a new place, such as the 1 in 99 to 100: roll from 0.
        const steps = roll.changed ? part.digit : animateOnMount ? NUMERALS.length : 0;

        return (
          <RollingNumberContext
            key={part.id}
            value={{numerals, part, slots, steps, trend: roll.trend}}
          >
            {children ? (
              children({source: part.source, type: part.type, value: part.value})
            ) : part.type === "digit" ? (
              <RollingNumberDigit />
            ) : (
              <RollingNumberSymbol />
            )}
          </RollingNumberContext>
        );
      })}
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Rolling Number Digit
 * -----------------------------------------------------------------------------------------------*/
interface RollingNumberDigitProps extends Omit<ComponentPropsWithRef<"span">, "children"> {
  /**
   * Draw each digit yourself, such as with an image. Called with 0 to 9 in every locale.
   * Omit to show the numeral as text.
   */
  children?: (digit: number) => ReactNode;
}

function RollingNumberDigit({className, ...props}: RollingNumberDigitProps) {
  const {numerals, part, slots, steps, trend} = useRollingNumberPart("Digit");

  return (
    <RollingDigit
      {...props}
      className={composeSlotClassName(slots.digit, className)}
      data-slot="rolling-number-digit"
      data-source={part.source}
      digit={part.digit}
      numerals={numerals}
      order={part.order}
      steps={steps}
      trend={trend}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * Rolling Number Symbol — separators, signs, currency and units. Never rolls.
 * -----------------------------------------------------------------------------------------------*/
interface RollingNumberSymbolProps extends ComponentPropsWithRef<"span"> {}

function RollingNumberSymbol({children, className, ...props}: RollingNumberSymbolProps) {
  const {part, slots} = useRollingNumberPart("Symbol");

  return (
    <span
      aria-hidden="true"
      {...props}
      className={composeSlotClassName(slots.symbol, className)}
      data-slot="rolling-number-symbol"
      data-source={part.source}
    >
      {children ?? part.value}
    </span>
  );
}

RollingNumberRoot.displayName = "SY INC.RollingNumber";
RollingNumberDigit.displayName = "SY INC.RollingNumber.Digit";
RollingNumberSymbol.displayName = "SY INC.RollingNumber.Symbol";

export {RollingNumberDigit, RollingNumberRoot, RollingNumberSymbol};

export type {
  RollingNumberDigitProps,
  RollingNumberPart,
  RollingNumberRootProps,
  RollingNumberSymbolProps,
};
