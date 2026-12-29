import type {ComponentProps} from "react";

import {CardStackContent, CardStackDots, CardStackItem, CardStackRoot} from "./card-stack";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CardStack = Object.assign(CardStackRoot, {
  Content: CardStackContent,
  Dots: CardStackDots,
  Item: CardStackItem,
  Root: CardStackRoot,
});

export type CardStack = {
  ContentProps: ComponentProps<typeof CardStackContent>;
  DotsProps: ComponentProps<typeof CardStackDots>;
  ItemProps: ComponentProps<typeof CardStackItem>;
  Props: ComponentProps<typeof CardStackRoot>;
  RootProps: ComponentProps<typeof CardStackRoot>;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {CardStackContent, CardStackDots, CardStackItem, CardStackRoot};

export type {
  CardStackContentProps,
  CardStackDotsProps,
  CardStackItemProps,
  CardStackRootProps,
  CardStackRootProps as CardStackProps,
} from "./card-stack";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export {cardStackVariants} from "@sy-inc/styles";

export type {CardStackVariants} from "@sy-inc/styles";
