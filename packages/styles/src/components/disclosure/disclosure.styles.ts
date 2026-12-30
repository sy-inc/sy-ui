import type {VariantProps} from "tailwind-variants";

import {tv} from "tailwind-variants";

export const disclosureVariants = tv({
  slots: {
    base: "disclosure",
    body: "disclosure__body",
    bodyInner: "disclosure__body-inner",
    content: "disclosure__content",
    heading: "disclosure__heading",
    indicator: "disclosure__indicator",
    trigger: "disclosure__trigger",
  },
});

export type DisclosureVariants = VariantProps<typeof disclosureVariants>;
