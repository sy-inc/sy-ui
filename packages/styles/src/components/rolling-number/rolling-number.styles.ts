import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const rollingNumberVariants = tv({
  defaultVariants: {variant: "plain"},
  slots: {
    accessibleText: "rolling-number__accessible-text",
    base: "rolling-number",
    digit: "rolling-number__digit",
    symbol: "rolling-number__symbol",
  },
  variants: {
    variant: {
      boxed: {base: "rolling-number--boxed"},
      plain: {base: "rolling-number--plain"},
    },
  },
});

export type RollingNumberVariants = VariantProps<typeof rollingNumberVariants>;
