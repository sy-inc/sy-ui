"use client";

import type {DisclosureGroupVariants} from "@sy-inc/styles";
import type {ComponentPropsWithRef} from "react";

import {disclosureGroupVariants} from "@sy-inc/styles";
import {DisclosureGroup as DisclosureGroupPrimitive} from "react-aria-components/DisclosureGroup";

import {composeTwRenderProps} from "../../utils/compose";

const slots = disclosureGroupVariants();

/* -------------------------------------------------------------------------------------------------
 * Disclosure Group Root
 * -----------------------------------------------------------------------------------------------*/
interface DisclosureGroupRootProps
  extends ComponentPropsWithRef<typeof DisclosureGroupPrimitive>, DisclosureGroupVariants {}

const DisclosureGroupRoot = ({className, ...props}: DisclosureGroupRootProps) => (
  <DisclosureGroupPrimitive
    data-slot="disclosure-group"
    {...props}
    className={composeTwRenderProps(className, slots.base())}
  />
);

DisclosureGroupRoot.displayName = "SY INC.DisclosureGroup";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {DisclosureGroupRoot};

export type {DisclosureGroupRootProps};
