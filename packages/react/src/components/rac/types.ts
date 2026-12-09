import type {PressEvent, useLocale} from "react-aria-components";

export type {
  Key,
  PressEvent,
  KeyboardEvent,
  HoverEvent,
  Selection,
  RangeValue,
  ValidationResult,
  RouterConfig,
} from "react-aria-components";
export type {Orientation} from "react-aria";
/* Not exported by react-aria or react-aria-components, so derived from types that carry them. */
export type Direction = ReturnType<typeof useLocale>["direction"];
export type PointerType = PressEvent["pointerType"];
export type {TimeValue, DateValue, DateRange, SortDescriptor} from "react-aria-components";
export type {
  Color,
  ColorFormat,
  ColorSpace,
  ColorChannel,
  ColorChannelRange,
  ColorAxes,
} from "react-aria-components";
