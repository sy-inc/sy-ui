"use client";

/* eslint-disable no-console */
/*
 * From https://github.com/adobe/react-spectrum/blob/0e69a1bf028448551b8e6c3ee936f41b8f70109a/packages/react-aria-components/src/utils.tsx
 * Remove it and import directly from react-aria-components when they export it.
 */

import type {AllHTMLAttributes, ReactElement} from "react";
import type {DOMRenderProps} from "react-aria-components";

import {mergeRefs, useLayoutEffect} from "@react-aria/utils";
import React, {useMemo, useRef} from "react";

export type {DOMRenderFunction, DOMRenderProps} from "react-aria-components";

// eslint-disable-next-line react-refresh/only-export-components
function DOMElement(
  ElementType: string,
  props: DOMRenderProps<any, any> & AllHTMLAttributes<HTMLElement> & {ref?: React.Ref<HTMLElement>},
) {
  const {ref: forwardedRef, render, ...otherProps} = props;
  const elementRef = useRef<HTMLElement | null>(null);
  const ref = useMemo(() => mergeRefs(forwardedRef, elementRef), [forwardedRef, elementRef]);

  useLayoutEffect(() => {
    if (typeof process !== "undefined" && process.env?.["NODE_ENV"] !== "production" && render) {
      if (!elementRef.current) {
        console.warn(
          "Ref was not connected to DOM element returned by custom `render` function. Did you forget to pass through or merge the `ref`?",
        );
      }
    }
  }, [ElementType, render]);

  const domProps: any = {...otherProps, ref};

  if (render) {
    return render(domProps, undefined);
  }

  return <ElementType {...domProps} />;
}

type DOMComponents = {
  [E in keyof React.JSX.IntrinsicElements]: (
    props: DOMRenderProps<E, any> & React.JSX.IntrinsicElements[E],
  ) => ReactElement;
};

const domComponentCache: Record<string, unknown> = {};

// Dynamically generates and caches components for each DOM element (e.g. `dom.button`).
export const dom = new Proxy(
  {},
  {
    get(_target, elementType) {
      if (typeof elementType !== "string") {
        return undefined;
      }

      let res = domComponentCache[elementType];

      if (!res) {
        res = DOMElement.bind(null, elementType);
        domComponentCache[elementType] = res;
      }

      return res;
    },
  },
) as DOMComponents;
