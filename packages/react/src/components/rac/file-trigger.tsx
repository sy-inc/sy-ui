"use client";

import type {ComponentPropsWithRef} from "react";

import {FileTrigger as FileTriggerPrimitive} from "react-aria-components/FileTrigger";
import {InputContext} from "react-aria-components/Input";

type FileTriggerProps = ComponentPropsWithRef<typeof FileTriggerPrimitive>;

/**
 * RAC's FileTrigger renders its hidden file input with RAC `Input`, which reads `InputContext`.
 * Inside a TextField that would hand the file input the field's `value`/`onChange`/`id`, and
 * browsers throw `InvalidStateError` on a non-empty file input value — so clear the context.
 */
const FileTrigger = (props: FileTriggerProps) => (
  <InputContext value={null}>
    <FileTriggerPrimitive {...props} />
  </InputContext>
);

FileTrigger.displayName = "SY INC.FileTrigger";

export {FileTrigger};
export type {FileTriggerProps};
