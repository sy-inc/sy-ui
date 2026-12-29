"use client";

import type {
  CSSProperties,
  ComponentPropsWithRef,
  DragEvent,
  MouseEvent,
  PointerEvent,
} from "react";

import {mergeProps, mergeRefs, useLayoutEffect} from "@react-aria/utils";
import {cardStackVariants} from "@sy-inc/styles";
import {Children, createContext, isValidElement, use, useRef, useState} from "react";
import {Button as ButtonPrimitive} from "react-aria-components/Button";
import {useControlledState} from "react-stately/useControlledState";

import {usePointerDrag} from "../../hooks/use-pointer-drag";
import {composeSlotClassName} from "../../utils/compose";

type CardStackDirection = "left" | "right";

const slots = cardStackVariants();

/** The index may be past the end after cards were removed; the pile is a loop, so wrap it. */
const wrap = (index: number, total: number) => ((index % total) + total) % total;

/* -------------------------------------------------------------------------------------------------
 * CardStack Context
 * -----------------------------------------------------------------------------------------------*/
interface CardStackContextValue {
  index: number;
  setIndex: (index: number) => void;
  setTotal: (total: number) => void;
  /** Reported by Content once mounted, 0 until then. */
  total: number;
}

interface CardStackItemContextValue {
  /** Which way the top card leaves. */
  direction: CardStackDirection;
  /** 0 is the top card. */
  depth: number;
  order: number;
  total: number;
}

const CardStackContext = createContext<CardStackContextValue | null>(null);
const CardStackItemContext = createContext<CardStackItemContextValue | null>(null);

const useCardStackContext = (part: string) => {
  const context = use(CardStackContext);

  if (!context) throw new Error(`CardStack.${part} must be rendered inside CardStack`);

  return context;
};

/* -------------------------------------------------------------------------------------------------
 * CardStack Root
 * -----------------------------------------------------------------------------------------------*/
interface CardStackRootProps extends ComponentPropsWithRef<"div"> {
  /** Card on top (controlled). */
  index?: number;
  /**
   * Card on top at first (uncontrolled).
   * @default 0
   */
  defaultIndex?: number;
  /** Called with the next card's index when the top card is thrown off. */
  onIndexChange?: (index: number) => void;
}

const CardStackRoot = ({
  children,
  className,
  defaultIndex = 0,
  index: controlledIndex,
  onIndexChange,
  ...props
}: CardStackRootProps) => {
  const [index, setIndex] = useControlledState(controlledIndex, defaultIndex, onIndexChange);
  const [total, setTotal] = useState(0);

  return (
    <CardStackContext value={{index, setIndex, setTotal, total}}>
      <div
        aria-roledescription={total === 1 ? undefined : "carousel"}
        role="group"
        {...props}
        className={composeSlotClassName(slots.base, className)}
        data-slot="card-stack"
      >
        {children}
      </div>
    </CardStackContext>
  );
};

CardStackRoot.displayName = "SY INC.CardStack";

/* -------------------------------------------------------------------------------------------------
 * CardStack Drag
 * -----------------------------------------------------------------------------------------------*/
// A card let go beyond this many px, or moving faster than this many px per ms, is thrown.
const THROW_DISTANCE = 60;
const THROW_VELOCITY = 0.5;
// px of drag over which the next card turns upright.
const REVEAL_DISTANCE = 160;

/** Writes the drag to CSS variables, so following the pointer never re-renders the cards. */
function useCardStackDrag(onThrow: (direction: CardStackDirection) => void) {
  const wasDragged = useRef(false);
  const drag = usePointerDrag({
    onEnd: ({currentTarget: content}, {isCancelled, offset, velocity}) => {
      content.removeAttribute("data-dragging");
      content.style.removeProperty("--card-stack-drag");
      content.style.removeProperty("--card-stack-reveal");
      if (isCancelled) return;
      if (Math.abs(offset) > THROW_DISTANCE || Math.sign(offset) * velocity > THROW_VELOCITY) {
        onThrow(offset < 0 ? "left" : "right");
      }
    },
    onMove: ({currentTarget: content}, offset) => {
      content.style.setProperty("--card-stack-drag", String(offset));
      content.style.setProperty(
        "--card-stack-reveal",
        String(Math.min(1, Math.abs(offset) / REVEAL_DISTANCE)),
      );
    },
    onStart: ({currentTarget: content}) => {
      wasDragged.current = true;
      content.setAttribute("data-dragging", "true");
    },
  });

  return {
    ...drag,
    onClickCapture: (event: MouseEvent) => {
      // The browser also sends a click after a drag. Keyboard clicks (detail 0) are never that one.
      if (!wasDragged.current || event.detail === 0) return;
      wasDragged.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
    // Images and links would start a native drag, which cancels the pointer.
    onDragStart: (event: DragEvent) => event.preventDefault(),
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      wasDragged.current = false;
      drag.onPointerDown(event);
    },
  };
}

/* -------------------------------------------------------------------------------------------------
 * CardStack Content
 * -----------------------------------------------------------------------------------------------*/
interface CardStackContentProps extends ComponentPropsWithRef<"div"> {
  /**
   * Accessible name of the button that throws the top card.
   * @default "Next card"
   */
  nextLabel?: string;
}

const CardStackContent = ({
  children,
  className,
  nextLabel = "Next card",
  ref,
  style,
  ...props
}: CardStackContentProps) => {
  const {index, setIndex, setTotal} = useCardStackContext("Content");
  const [direction, setDirection] = useState<CardStackDirection>("left");
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cards = Children.toArray(children).filter(isValidElement);
  const total = cards.length;
  const current = wrap(index, total);
  const isStatic = total < 2;

  useLayoutEffect(() => setTotal(total), [setTotal, total]);

  const throwTop = (to: CardStackDirection) => {
    // The leaving card turns inert; focus inside it would fall back to the page.
    if (contentRef.current?.contains(document.activeElement)) {
      triggerRef.current?.focus({preventScroll: true});
    }
    setDirection(to);
    setIndex(wrap(current + 1, total));
  };
  const dragProps = useCardStackDrag(throwTop);
  const throwProps = {
    ...dragProps,
    onClick: (event: MouseEvent) => {
      const isOnControl = (event.target as HTMLElement).closest(
        "button, a, input, textarea, select, [contenteditable=true]",
      );

      if (!isOnControl) throwTop("left");
    },
  };
  // eslint-disable-next-line react-hooks/refs -- the handlers read refs only when an event fires
  const domProps = isStatic ? props : mergeProps(props, throwProps);

  return (
    <div
      aria-live={isStatic ? undefined : "polite"}
      {...domProps}
      ref={mergeRefs(contentRef, ref)}
      className={composeSlotClassName(slots.content, className)}
      data-count={total}
      data-slot="card-stack-content"
      style={{"--card-stack-count": total, ...style} as CSSProperties}
    >
      {!isStatic && (
        <ButtonPrimitive
          ref={triggerRef}
          aria-label={nextLabel}
          className={slots.trigger()}
          data-slot="card-stack-trigger"
          onPress={() => throwTop("left")}
        />
      )}
      {cards.map((card, order) => (
        <CardStackItemContext
          key={card.key}
          value={{depth: wrap(order - current, total), direction, order, total}}
        >
          {card}
        </CardStackItemContext>
      ))}
    </div>
  );
};

CardStackContent.displayName = "SY INC.CardStack.Content";

/* -------------------------------------------------------------------------------------------------
 * CardStack Item
 * -----------------------------------------------------------------------------------------------*/
interface CardStackItemProps extends ComponentPropsWithRef<"div"> {}

const CardStackItem = ({className, ref, style, ...props}: CardStackItemProps) => {
  const context = use(CardStackItemContext);

  if (!context) throw new Error("CardStack.Item must be rendered inside CardStack.Content");

  const {depth, direction, order, total} = context;
  const isTop = depth === 0;
  const itemRef = useRef<HTMLDivElement>(null);
  // A card that stops being the top one flies off first, then takes its place at the bottom. The
  // direction is kept per card, so the next throw cannot turn it around in the air.
  const [flight, setFlight] = useState<{direction?: CardStackDirection; isTop: boolean}>({isTop});

  if (flight.isTop !== isTop) setFlight({direction: isTop ? undefined : direction, isTop});

  useLayoutEffect(() => {
    if (!flight.direction) return;

    const land = () => setFlight(({isTop}) => ({isTop}));
    const animations = itemRef.current?.getAnimations?.() ?? [];

    // Reduced motion: land before the browser paints the card off to the side.
    if (!animations.length) return land();

    let isActive = true;

    // Settled rather than finished: a flight the browser cancels still has to land.
    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (isActive) land();
    });

    return () => {
      isActive = false;
    };
  }, [flight.direction]);

  return (
    <div
      {...(total > 1 && {
        "aria-label": `${order + 1} / ${total}`,
        "aria-roledescription": "slide",
        role: "group",
      })}
      {...props}
      ref={mergeRefs(itemRef, ref)}
      className={composeSlotClassName(slots.item, className)}
      data-current={isTop ? "true" : undefined}
      data-depth={depth}
      data-exiting={flight.direction}
      data-slot="card-stack-item"
      inert={!isTop}
      style={{"--card-stack-depth": depth, ...style} as CSSProperties}
    />
  );
};

CardStackItem.displayName = "SY INC.CardStack.Item";

/* -------------------------------------------------------------------------------------------------
 * CardStack Dots
 * -----------------------------------------------------------------------------------------------*/
interface CardStackDotsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {}

/** Shows the position only; each card already announces its own. */
const CardStackDots = ({className, ...props}: CardStackDotsProps) => {
  const {index, total} = useCardStackContext("Dots");

  if (total === 1) return null;

  return (
    <div
      aria-hidden="true"
      {...props}
      className={composeSlotClassName(slots.dots, className)}
      data-slot="card-stack-dots"
    >
      {Array.from({length: total}, (_, order) => (
        <span
          key={order}
          className={slots.dot()}
          data-current={order === wrap(index, total) ? "true" : undefined}
          data-slot="card-stack-dot"
        />
      ))}
    </div>
  );
};

CardStackDots.displayName = "SY INC.CardStack.Dots";

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export {CardStackContent, CardStackDots, CardStackItem, CardStackRoot};

export type {CardStackContentProps, CardStackDotsProps, CardStackItemProps, CardStackRootProps};
