"use client";

import type {DOMRenderProps} from "../../utils/dom";
import type {AvatarVariants} from "@sy-inc/styles";
import type {ComponentPropsWithRef} from "react";

import {useLayoutEffect} from "@react-aria/utils";
import {avatarVariants} from "@sy-inc/styles";
import React, {createContext, use, useEffect, useState} from "react";

import {composeSlotClassName} from "../../utils/compose";
import {dom} from "../../utils/dom";
import {AvatarGroupContext} from "../avatar-group/avatar-group-context";

/* ------------------------------------------------------------------------------------------------
 * Avatar Context
 * --------------------------------------------------------------------------------------------- */
type AvatarContext = {
  slots?: ReturnType<typeof avatarVariants>;
  isImageLoaded: boolean;
  setIsImageLoaded: (isLoaded: boolean) => void;
};

const AvatarContext = createContext<AvatarContext>({
  isImageLoaded: false,
  setIsImageLoaded: () => {},
});

/* -------------------------------------------------------------------------------------------------
 * Avatar Root
 * -----------------------------------------------------------------------------------------------*/
interface AvatarRootProps
  extends
    Omit<ComponentPropsWithRef<"span">, "color">,
    AvatarVariants,
    DOMRenderProps<"span", undefined> {
  __avatar_group_child?: boolean;
}

const AvatarRoot = ({
  __avatar_group_child: isAvatarGroupChild,
  className,
  color,
  size,
  variant,
  ...props
}: AvatarRootProps) => {
  const avatarGroupContext = use(AvatarGroupContext);
  const shouldUseContext = isAvatarGroupChild === true;
  const finalSize = size ?? (shouldUseContext ? avatarGroupContext.size : undefined);
  const finalColor = color ?? (shouldUseContext ? avatarGroupContext.color : undefined);
  const finalVariant = variant ?? (shouldUseContext ? avatarGroupContext.variant : undefined);
  const slots = React.useMemo(
    () => avatarVariants({color: finalColor, size: finalSize, variant: finalVariant}),
    [finalColor, finalSize, finalVariant],
  );
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const context = React.useMemo(
    () => ({isImageLoaded, setIsImageLoaded, slots}),
    [isImageLoaded, slots],
  );

  return (
    <AvatarContext value={context}>
      <dom.span {...props} className={slots.base({className})} />
    </AvatarContext>
  );
};

AvatarRoot.displayName = "SY INC.Avatar";

/* -------------------------------------------------------------------------------------------------
 * Avatar Image
 * -----------------------------------------------------------------------------------------------*/
interface AvatarImageProps extends ComponentPropsWithRef<"img">, DOMRenderProps<"img", undefined> {}

/** Renders only once the image has loaded, so Avatar.Fallback covers loading and errors. */
const AvatarImage = ({className, crossOrigin, referrerPolicy, src, ...props}: AvatarImageProps) => {
  const {isImageLoaded, setIsImageLoaded, slots} = use(AvatarContext);

  // Preloads off-DOM, so a broken or slow `src` never paints a broken image.
  useLayoutEffect(() => {
    if (typeof src !== "string" || !src) return;

    const image = new window.Image();
    const handleLoad = () => setIsImageLoaded(image.naturalWidth > 0);

    image.addEventListener("load", handleLoad);
    if (referrerPolicy) image.referrerPolicy = referrerPolicy;
    image.crossOrigin = crossOrigin ?? null;
    image.src = src;
    if (image.complete) handleLoad();

    return () => {
      image.removeEventListener("load", handleLoad);
      setIsImageLoaded(false);
    };
  }, [src, crossOrigin, referrerPolicy, setIsImageLoaded]);

  if (!isImageLoaded) return null;

  return (
    <dom.img
      {...props}
      className={composeSlotClassName(slots?.image, className)}
      crossOrigin={crossOrigin}
      referrerPolicy={referrerPolicy}
      src={src}
    />
  );
};

AvatarImage.displayName = "SY INC.Avatar.Image";

/* -------------------------------------------------------------------------------------------------
 * Avatar Fallback
 * -----------------------------------------------------------------------------------------------*/
interface AvatarFallbackProps
  extends Omit<ComponentPropsWithRef<"span">, "color">, DOMRenderProps<"span", undefined> {
  color?: AvatarVariants["color"];
  /** Waits this long before showing, so a fast-loading image does not flash the fallback. */
  delayMs?: number;
}

const AvatarFallback = ({className, color, delayMs, ...props}: AvatarFallbackProps) => {
  const {isImageLoaded, slots} = use(AvatarContext);
  const [canRender, setCanRender] = useState(delayMs === undefined);

  useEffect(() => {
    if (delayMs === undefined) return;
    const timer = window.setTimeout(() => setCanRender(true), delayMs);

    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!canRender || isImageLoaded) return null;

  return (
    <dom.span
      data-slot="avatar-fallback"
      {...props}
      className={composeSlotClassName(slots?.fallback, className, {color})}
    />
  );
};

AvatarFallback.displayName = "SY INC.Avatar.Fallback";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {AvatarRoot, AvatarImage, AvatarFallback};

export type {AvatarRootProps, AvatarImageProps, AvatarFallbackProps};
