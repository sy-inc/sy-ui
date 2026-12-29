import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const cardStackVariants = tv({
  slots: {
    base: "card-stack",
    content: "card-stack__content",
    dot: "card-stack__dot",
    dots: "card-stack__dots",
    item: "card-stack__item",
    trigger: "card-stack__trigger",
  },
});

export type CardStackVariants = VariantProps<typeof cardStackVariants>;
