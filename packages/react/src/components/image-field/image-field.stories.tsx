import type {ImageFieldProps} from "./index";
import type {Meta, StoryObj} from "@storybook/react";
import type {ReactNode} from "react";

import {useEffect, useRef, useState} from "react";

import {Button} from "../button";
import {Description} from "../description";
import {Label} from "../label";

import {ImageField} from "./index";

const square = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><circle cx="256" cy="256" r="230" fill="#223d8d"/><circle cx="256" cy="256" r="150" fill="#ffdb00"/><text x="256" y="290" text-anchor="middle" font-size="100" font-family="sans-serif" fill="#223d8d">4D</text></svg>')}`;
const banner = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="500"><path fill="#342e81" d="M0 0h1600v500H0z"/><text x="100" y="220" fill="white" font-size="90" font-family="sans-serif">Daily Bonus</text><text x="100" y="330" fill="#ddddff" font-size="50" font-family="sans-serif">+20% on first deposit</text></svg>')}`;

const images: Record<string, string> = {"/banner.svg": banner, "/square.svg": square};
const resolveSrc = (path: string) => images[path] ?? path;

// A transfer that takes a moment and honors cancellation.
const transfer = async ({onProgress, signal}: Parameters<ImageFieldProps["onUpload"]>[1]) => {
  signal.throwIfAborted();
  await new Promise<void>((resolve, reject) => {
    const cancel = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, 1500);

    signal.addEventListener("abort", cancel, {once: true});
    onProgress(0.64);
  });
  signal.throwIfAborted();
};

// Local Storybook upload: the selected file is the result, without a storage service.
const upload: ImageFieldProps["onUpload"] = async (file, context) => {
  await transfer(context);

  return URL.createObjectURL(file);
};

// Stands in for a server-side import: the link itself becomes the stored path.
const importUrl: NonNullable<ImageFieldProps["onUploadUrl"]> = async (url, context) => {
  await transfer(context);
  if (!/\.(avif|gif|jpe?g|png|svg|webp)([?#]|$)/i.test(url))
    throw new Error("This link is not an image");

  return url;
};

function useStoryValue(initialValue: string) {
  const [value, setValue] = useState(initialValue);

  useEffect(
    () => () => {
      if (value.startsWith("blob:")) URL.revokeObjectURL(value);
    },
    [value],
  );

  return [value, setValue] as const;
}

// The full composition: every part is written out, nothing is configured through props.
const parts = (label: string, placeholder?: ReactNode) => (
  <>
    <Label>{label}</Label>
    <ImageField.Frame>
      {!!placeholder && <ImageField.Placeholder>{placeholder}</ImageField.Placeholder>}
      <ImageField.Actions />
    </ImageField.Frame>
    <ImageField.Meta />
  </>
);

function Example(props: ImageFieldProps) {
  const [value, setValue] = useStoryValue(props.value);

  return <ImageField {...props} value={value} onChange={setValue} />;
}

const meta = {
  args: {
    aspectRatio: 1,
    children: parts("Logo"),
    onChange: () => {},
    onUpload: upload,
    recommendedWidth: 512,
    resolveSrc,
    value: "",
  },
  component: ImageField,
  parameters: {layout: "padded"},
  render: (args) => <Example {...args} />,
  title: "Components/ImageField",
} satisfies Meta<typeof ImageField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Uploaded: Story = {args: {value: "/square.svg"}};
export const Disabled: Story = {args: {isDisabled: true, value: "/square.svg"}};
// `aspectRatio` widens the frame from its height.
export const Banner: Story = {
  args: {
    aspectRatio: 16 / 5,
    children: parts("Banner"),
    recommendedWidth: 1600,
    value: "/banner.svg",
  },
};
// Fill the container: the height follows the ratio.
export const FullWidth: Story = {
  args: {
    aspectRatio: 16 / 5,
    children: (
      <>
        <Label>Banner</Label>
        <ImageField.Frame className="aspect-[var(--image-field-ratio,16/9)] w-full">
          <ImageField.Actions />
        </ImageField.Frame>
        <ImageField.Meta />
      </>
    ),
    recommendedWidth: 1600,
    value: "/banner.svg",
  },
};
// The consumer owns the size: write it on Frame.
export const Sized: Story = {
  args: {
    children: (
      <>
        <Label>Logo</Label>
        <ImageField.Frame className="size-32">
          <ImageField.Actions />
        </ImageField.Frame>
        <ImageField.Meta />
      </>
    ),
    value: "/square.svg",
  },
};
// Text only where it's needed: Placeholder replaces the default upload icon.
export const WithText: Story = {
  args: {
    children: (
      <>
        <Label>Banner</Label>
        <ImageField.Frame className="h-28 w-full">
          <ImageField.Placeholder>Click or drop to upload</ImageField.Placeholder>
          <ImageField.Actions />
        </ImageField.Frame>
        <ImageField.Meta />
      </>
    ),
  },
};
// Actions composed beside the frame render as plain buttons next to it.
export const ActionsOutside: Story = {
  args: {
    children: (
      <>
        <Label>Logo</Label>
        <ImageField.Frame />
        <ImageField.Actions />
        <ImageField.Meta />
      </>
    ),
    value: "/square.svg",
  },
};
export const AnyRatio: Story = {
  args: {aspectRatio: undefined, children: parts("Movie banner"), value: "/square.svg"},
};
// The title lives elsewhere on the page: no Label part, `aria-label` names the field.
export const WithoutVisibleLabel: Story = {
  args: {"aria-label": "Logo", children: undefined, value: "/square.svg"},
};
export const Composition: Story = {
  args: {
    aspectRatio: 1,
    children: (
      <>
        <Label>Logo</Label>
        <ImageField.Frame>
          <ImageField.Actions />
        </ImageField.Frame>
        <ImageField.Meta>
          <ImageField.Warning />
          <Description>Shown on the member site header</Description>
        </ImageField.Meta>
      </>
    ),
    value: "/square.svg",
  },
};

// `onUploadUrl` imports a pasted or dragged link through the same states as a file; a link that
// is not an image fails with retry in the toolbar. `allowsHoverPaste` sends a paste (link or
// image) to the field under the pointer, so neither field needs focus first.
export const LinkImport: Story = {
  args: {
    allowsHoverPaste: true,
    aspectRatio: undefined,
    getUploadErrorMessage: (error) => (error instanceof Error ? error.message : null),
    onUploadUrl: importUrl,
    recommendedWidth: undefined,
  },
  render: (args) => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-10">
        <Example {...args}>{parts("Logo")}</Example>
        <Example {...args}>{parts("Banner")}</Example>
      </div>
      <Description>
        Copy an image link or an image, rest the pointer on a field and paste. Dragging a link onto
        a field imports it too.
      </Description>
    </div>
  ),
};

// Recipe: the default pill restyled into a hover overlay using only the exported parts.
const overlayButton = "bg-white/15 text-white backdrop-blur-sm hover:bg-white/25";

export const HoverOverlay: Story = {
  args: {
    children: (
      <>
        <Label>Logo</Label>
        <ImageField.Frame className="group">
          <ImageField.Actions className="pointer-events-none absolute inset-0 m-0 max-w-none justify-center gap-2 rounded-none bg-black/50 opacity-0 shadow-none backdrop-blur-none transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 [&_button]:pointer-events-auto">
            <ImageField.ReplaceTrigger className={overlayButton} />
            <ImageField.RetryButton />
            <ImageField.RemoveButton variant="danger" />
          </ImageField.Actions>
        </ImageField.Frame>
        <ImageField.Meta />
      </>
    ),
    value: "/square.svg",
  },
};

// Per-state toolbar: "Library" shows with or without an image, "Copy link" only with one.
// The wider toolbar stretches the square frame into a rectangle.
export const PerStateActions: Story = {
  render: function Render(args) {
    const [value, setValue] = useStoryValue(args.value);

    return (
      <ImageField {...args} value={value} onChange={setValue}>
        <Label>Logo</Label>
        <ImageField.Frame>
          <ImageField.Actions>
            {({isEmpty, isUploading}) => (
              <>
                <ImageField.CancelButton />
                <ImageField.RetryButton />
                <ImageField.ReplaceTrigger />
                <ImageField.RemoveButton />
                {!isUploading && (
                  <Button size="sm" variant="ghost" onPress={() => setValue("/square.svg")}>
                    Library
                  </Button>
                )}
                {!isEmpty && !isUploading && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={() => navigator.clipboard.writeText(value)}
                  >
                    Copy link
                  </Button>
                )}
              </>
            )}
          </ImageField.Actions>
        </ImageField.Frame>
        <ImageField.Meta />
      </ImageField>
    );
  },
};

const states = [
  "Empty",
  "Dragging",
  "Uploading",
  "Uploaded",
  "Ratio mismatch",
  "Upload failed",
  "Placeholder",
  "Broken URL",
] as const;

function StateExample({index, wide}: {index: number; wide: boolean}) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useStoryValue(
    index === 3 || index === 5
      ? wide
        ? "/banner.svg"
        : "/square.svg"
      : index === 4
        ? wide
          ? "/square.svg"
          : "/banner.svg"
        : index === 7
          ? "/unavailable-image.png"
          : "",
  );

  useEffect(() => {
    const area = ref.current?.querySelector('[data-slot="drop-zone-area"]');

    if (index === 1) area?.setAttribute("data-drop-target", "true");
    if (index !== 2 && index !== 5) return;
    // Seed the real FileTrigger so stories exercise the same upload state as consumers.
    const input = ref.current?.querySelector<HTMLInputElement>('input[type="file"]');
    const transfer = new DataTransfer();

    transfer.items.add(
      new File(
        [
          '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="500"><path fill="#342e81" d="M0 0h1600v500H0z"/></svg>',
        ],
        "banner.svg",
        {type: "image/svg+xml"},
      ),
    );
    if (input) {
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", {bubbles: true}));
    }
  }, [index]);

  return (
    <ImageField
      ref={ref}
      accept="image/*"
      aspectRatio={wide ? 16 / 5 : 1}
      labels={index === 1 ? {upload: "Release to upload"} : undefined}
      resolveSrc={resolveSrc}
      value={value}
      onChange={setValue}
      onUpload={async (file, context) => {
        if (index === 5) throw new Error("Upload failed");
        if (index === 2) {
          context.onProgress(0.64);

          return new Promise<string>(() => {});
        }

        return upload(file, context);
      }}
    >
      {parts(
        states[index]!,
        index === 6 && <img alt="Inherited banner supplied by the app" src={banner} />,
      )}
    </ImageField>
  );
}

export const StateMatrix: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      {[false, true].map((wide) => (
        <section key={String(wide)}>
          <h2 className="mb-4 text-lg font-semibold">{wide ? "16 : 5" : "1 : 1"}</h2>
          <div
            className={
              wide
                ? "grid grid-cols-1 gap-6 lg:grid-cols-2"
                : "grid grid-cols-2 gap-6 md:grid-cols-4"
            }
          >
            {states.map((state, index) => (
              <StateExample key={state} index={index} wide={wide} />
            ))}
          </div>
        </section>
      ))}
    </div>
  ),
};
