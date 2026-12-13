import type {DropEvent} from "react-aria";
import type {DropItem, FileDropItem} from "react-aria-components";

/** Builds the RAC file item shape `addFiles` accepts. */
export const createFileDropItem = (file: File): FileDropItem => ({
  getFile: async () => file,
  getText: async () => file.text(),
  kind: "file",
  name: file.name,
  type: file.type,
});

/** Builds the RAC text item a dragged or pasted link arrives as. */
export const createTextDropItem = (text: string, type = "text/plain"): DropItem => ({
  getText: async () => text,
  kind: "text",
  types: new Set([type]),
});

/** Builds a RAC directory item whose entries are walked recursively. */
export const createDirectoryDropItem = (name: string, entries: DropItem[]): DropItem => ({
  getEntries: async function* () {
    for (const entry of entries) yield entry as FileDropItem;
  },
  kind: "directory",
  name,
});

/** Builds the RAC drop event shape `addFiles` accepts. */
export const createDropEvent = (items: DropItem[]): DropEvent => ({
  dropOperation: "copy",
  items,
  type: "drop",
  x: 0,
  y: 0,
});
