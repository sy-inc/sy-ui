"use client";

/* Portions adapted from HeroUI v3.2.7 (Apache-2.0), PRs #6879, 6947, 6959.
 * Source: https://github.com/heroui-inc/heroui/tree/v3.2.7 */

import type {Booleanish} from "../../utils/assertion";
import type {DOMRenderProps} from "../../utils/dom";
import type {SurfaceVariants} from "../surface";
import type {AutocompleteVariants} from "@sy-inc/styles";
import type {ComponentPropsWithRef, ReactNode, RefObject} from "react";

import {mergeRefs} from "@react-aria/utils";
import {autocompleteVariants} from "@sy-inc/styles";
import React, {createContext, use, useRef} from "react";
import {useIsHidden} from "react-aria/private/collections/Hidden";
import {Autocomplete as AutocompletePrimitive} from "react-aria-components/Autocomplete";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {Group as GroupPrimitive} from "react-aria-components/Group";
import {Popover as PopoverPrimitive} from "react-aria-components/Popover";
import {
  Select as SelectPrimitive,
  SelectStateContext,
  SelectValue as SelectValuePrimitive,
} from "react-aria-components/Select";

import {useDeferredOpen} from "../../hooks/use-deferred-open";
import {usePopoverExitHold} from "../../hooks/use-popover-exit-hold";
import {dataAttr} from "../../utils/assertion";
import {composeSlotClassName, composeTwRenderProps} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {FieldSlotsGate} from "../../utils/field-slots-gate";
import {CloseIcon, IconChevronDown} from "../icons";
import {SurfaceContext} from "../surface";

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Context
 * -----------------------------------------------------------------------------------------------*/
type AutocompleteContext = {
  slots?: ReturnType<typeof autocompleteVariants>;
  onClear?: () => void;
  triggerRef: RefObject<HTMLDivElement | null>;
  clearButtonRef: RefObject<HTMLButtonElement | null>;
  isDisabled?: boolean;
};

const AutocompleteContext = createContext<AutocompleteContext>({
  clearButtonRef: {current: null} as RefObject<HTMLButtonElement | null>,
  isDisabled: false,
  triggerRef: {current: null} as RefObject<HTMLDivElement | null>,
});

const DEFAULT_SURFACE_CONTEXT = {variant: "default" as SurfaceVariants["variant"]};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Root
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteRootProps<T extends object, M extends "single" | "multiple" = "single">
  extends ComponentPropsWithRef<typeof SelectPrimitive<T, M>>, AutocompleteVariants {
  items?: Iterable<T, M>;
  // Handler that is called when the clear button is pressed.
  onClear?: () => void;
}

const AutocompleteRoot = <T extends object = object, M extends "single" | "multiple" = "single">({
  children,
  className,
  fullWidth,
  isDisabled,
  onClear,
  variant,
  ...props
}: AutocompleteRootProps<T, M>) => {
  const slots = React.useMemo(
    () => autocompleteVariants({fullWidth, variant}),
    [fullWidth, variant],
  );
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const clearButtonRef = useRef<HTMLButtonElement | null>(null);

  const context = React.useMemo<AutocompleteContext>(
    () => ({clearButtonRef, isDisabled, onClear, slots, triggerRef}),
    [slots, onClear, isDisabled],
  );

  return (
    <FieldSlotsGate>
      <AutocompleteContext value={context}>
        <SelectPrimitive
          data-slot="autocomplete"
          {...props}
          className={composeTwRenderProps(className, slots?.base())}
          isDisabled={isDisabled}
        >
          {children}
        </SelectPrimitive>
      </AutocompleteContext>
    </FieldSlotsGate>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Trigger
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteTriggerProps extends ComponentPropsWithRef<typeof GroupPrimitive> {}

const AutocompleteTrigger = ({
  children,
  className,
  isDisabled: isDisabledProp,
  onClick,
  ref,
  ...props
}: AutocompleteTriggerProps) => {
  const {clearButtonRef, isDisabled: rootDisabled, slots, triggerRef} = use(AutocompleteContext);
  const state = use(SelectStateContext);
  const isDisabled = isDisabledProp ?? rootDisabled ?? false;
  const isHidden = useIsHidden();

  const mergedRef = React.useMemo(() => mergeRefs(triggerRef, ref), [triggerRef, ref]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't toggle if clicking the clear button
    if (clearButtonRef.current?.contains(e.target as Node)) {
      return;
    }
    onClick?.(e);
    state?.toggle();
  };

  if (isHidden) {
    return null;
  }

  return (
    <GroupPrimitive
      ref={mergedRef}
      className={composeTwRenderProps(className, slots?.trigger())}
      data-slot="autocomplete-trigger"
      isDisabled={isDisabled}
      onClick={handleClick}
      {...props}
    >
      {children}
    </GroupPrimitive>
  );
};

AutocompleteTrigger.displayName = "SY INC.Autocomplete.Trigger";

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Value
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteValueProps extends ComponentPropsWithRef<typeof SelectValuePrimitive> {}

const AutocompleteValue = ({children, className, ...props}: AutocompleteValueProps) => {
  const {slots} = use(AutocompleteContext);

  return (
    <SelectValuePrimitive
      className={composeTwRenderProps(className, slots?.value())}
      data-slot="autocomplete-value"
      {...props}
    >
      {children}
    </SelectValuePrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Indicator
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteIndicatorProps<
  E extends keyof React.JSX.IntrinsicElements = "svg",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const AutocompleteIndicator = <E extends keyof React.JSX.IntrinsicElements = "svg">({
  children,
  className,
  ...props
}: AutocompleteIndicatorProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof AutocompleteIndicatorProps<E>>) => {
  const {slots} = use(AutocompleteContext);
  const state = use(SelectStateContext);
  const isOpen = useDeferredOpen(Boolean(state?.isOpen));

  const indicator =
    children && React.isValidElement(children) ? (
      React.cloneElement(
        children as React.ReactElement<{
          className?: string;
          "data-slot"?: "autocomplete-indicator";
          "data-open"?: Booleanish;
        }>,
        {
          ...(props as any),
          className: composeSlotClassName(slots?.indicator, className),
          "data-open": dataAttr(isOpen),
          "data-slot": "autocomplete-indicator",
        },
      )
    ) : (
      <IconChevronDown
        className={composeSlotClassName(slots?.indicator, className)}
        data-open={dataAttr(isOpen)}
        data-slot="autocomplete-default-indicator"
        {...(props as any)}
      />
    );

  return (
    <ButtonPrimitive className={slots?.toggle()} data-slot="autocomplete-toggle">
      {indicator}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Popover
 * -----------------------------------------------------------------------------------------------*/
interface AutocompletePopoverProps extends Omit<
  ComponentPropsWithRef<typeof PopoverPrimitive>,
  "children"
> {
  children: React.ReactNode;
}

// The popover measures `triggerRef` itself and exposes it as `--trigger-width`.
const AutocompletePopover = ({
  children,
  className,
  placement = "bottom",
  ...props
}: AutocompletePopoverProps) => {
  const {slots, triggerRef} = use(AutocompleteContext);
  const hold = usePopoverExitHold(props);

  return (
    <SurfaceContext value={DEFAULT_SURFACE_CONTEXT}>
      <PopoverPrimitive
        {...props}
        {...hold}
        className={composeTwRenderProps(className, slots?.popover())}
        data-slot="autocomplete-popover"
        placement={placement}
        triggerRef={triggerRef}
      >
        {children}
      </PopoverPrimitive>
    </SurfaceContext>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Filter
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteFilterProps extends ComponentPropsWithRef<typeof AutocompletePrimitive> {}

const AutocompleteFilter = ({children, ...props}: AutocompleteFilterProps) => {
  return (
    <AutocompletePrimitive data-slot="autocomplete-filter" {...props}>
      {children}
    </AutocompletePrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Autocomplete Clear Button
 * -----------------------------------------------------------------------------------------------*/
interface AutocompleteClearButtonProps<
  E extends keyof React.JSX.IntrinsicElements = "button",
> extends DOMRenderProps<E, undefined> {
  children?: ReactNode;
  className?: string;
}

const AutocompleteClearButton = <E extends keyof React.JSX.IntrinsicElements = "button">({
  className,
  onClick,
  ref,
  ...props
}: AutocompleteClearButtonProps<E> &
  Omit<React.JSX.IntrinsicElements[E], keyof AutocompleteClearButtonProps<E>>) => {
  const {clearButtonRef, isDisabled, onClear, slots} = use(AutocompleteContext);
  const state = use(SelectStateContext);

  const mergedRef = React.useMemo(
    () => mergeRefs(clearButtonRef, ref as any),
    [clearButtonRef, ref],
  );

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    state?.selectionManager.setSelectedKeys(new Set());
    onClear?.();
    onClick?.(e as any);
  };

  const isEmpty = state?.selectionManager.selectedKeys.size === 0;

  return (
    <dom.button
      ref={mergedRef}
      aria-hidden={isEmpty || undefined}
      aria-label="Clear selection"
      className={slots?.clearButton({className})}
      data-empty={dataAttr(isEmpty)}
      data-slot="autocomplete-clear-button"
      disabled={isDisabled ?? false}
      tabIndex={-1}
      type="button"
      onClick={handleClick}
      {...(props as any)}
    >
      <CloseIcon data-slot="autocomplete-clear-button-icon" />
    </dom.button>
  );
};

AutocompleteRoot.displayName = "SY INC.Autocomplete";
AutocompleteValue.displayName = "SY INC.Autocomplete.Value";
AutocompleteIndicator.displayName = "SY INC.Autocomplete.Indicator";
AutocompletePopover.displayName = "SY INC.Autocomplete.Popover";
AutocompleteFilter.displayName = "SY INC.Autocomplete.Filter";
AutocompleteClearButton.displayName = "SY INC.Autocomplete.ClearButton";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {
  AutocompleteRoot,
  AutocompleteTrigger,
  AutocompleteValue,
  AutocompleteIndicator,
  AutocompletePopover,
  AutocompleteFilter,
  AutocompleteClearButton,
};

export type {
  AutocompleteRootProps,
  AutocompleteTriggerProps,
  AutocompleteValueProps,
  AutocompleteIndicatorProps,
  AutocompletePopoverProps,
  AutocompleteFilterProps,
  AutocompleteClearButtonProps,
};
