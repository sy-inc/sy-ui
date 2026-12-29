import type {ComponentProps} from "react";

import {RollingNumberDigit, RollingNumberRoot, RollingNumberSymbol} from "./rolling-number";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const RollingNumber = Object.assign(RollingNumberRoot, {
  Root: RollingNumberRoot,
  Digit: RollingNumberDigit,
  Symbol: RollingNumberSymbol,
});

export type RollingNumber = {
  Props: ComponentProps<typeof RollingNumberRoot>;
  RootProps: ComponentProps<typeof RollingNumberRoot>;
  DigitProps: ComponentProps<typeof RollingNumberDigit>;
  SymbolProps: ComponentProps<typeof RollingNumberSymbol>;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {RollingNumberDigit, RollingNumberRoot, RollingNumberSymbol};

export type {
  RollingNumberDigitProps,
  RollingNumberPart,
  RollingNumberRootProps,
  RollingNumberRootProps as RollingNumberProps,
  RollingNumberSymbolProps,
} from "./rolling-number";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export {rollingNumberVariants} from "@sy-inc/styles";

export type {RollingNumberVariants} from "@sy-inc/styles";
