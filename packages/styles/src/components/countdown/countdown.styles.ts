import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const countdownVariants = tv({
  defaultVariants: {size: "md"},
  slots: {
    accessibleText: "countdown__accessible-text",
    base: "countdown",
    digit: "rolling-number__digit countdown__digit",
    label: "countdown__label",
    segment: "countdown__segment",
    value: "countdown__value",
  },
  variants: {
    size: {lg: {base: "countdown--lg"}, md: {base: "countdown--md"}, sm: {base: "countdown--sm"}},
  },
});

export type CountdownVariants = VariantProps<typeof countdownVariants>;
