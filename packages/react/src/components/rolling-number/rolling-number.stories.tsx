import type {RollingNumberProps} from "./index";
import type {Meta, StoryObj} from "@storybook/react";
import type {CSSProperties} from "react";

import {useState} from "react";

import {Button} from "../button";

import {RollingNumber} from "./index";

const meta = {
  title: "Components/RollingNumber",
  component: RollingNumber,
  parameters: {layout: "centered"},
  argTypes: {
    animateOnMount: {control: "boolean"},
    children: {control: false},
    formatOptions: {control: "object"},
    value: {control: "number"},
    variant: {control: "select", options: ["plain", "boxed"]},
  },
  args: {animateOnMount: true, value: 1289.5},
} satisfies Meta<typeof RollingNumber>;

export default meta;
type Story = StoryObj<typeof meta>;

const twoDigits = {minimumIntegerDigits: 2} satisfies Intl.NumberFormatOptions;
const money = {currency: "MYR", style: "currency"} satisfies Intl.NumberFormatOptions;

export const Default: Story = {
  render: (args) => (
    <span className="text-4xl font-semibold">
      <RollingNumber {...args} />
    </span>
  ),
};

function VariantsExample({animateOnMount}: RollingNumberProps) {
  const [number, setNumber] = useState(9);
  const [replays, setReplays] = useState(0);
  const rows = [
    {formatOptions: undefined, label: "One digit", value: number % 10},
    {formatOptions: twoDigits, label: "Two digits", value: number % 100},
    {formatOptions: money, label: "Many digits", value: number * 137.25},
  ];

  return (
    <div className="flex flex-col gap-6">
      <div
        key={replays}
        className="grid grid-cols-[auto_auto_auto] items-center gap-x-10 gap-y-6 text-3xl font-semibold"
      >
        {rows.map(({formatOptions, label, value}) => (
          <div key={label} className="contents">
            <span className="text-sm font-normal text-muted">{label}</span>
            {(["plain", "boxed"] as const).map((variant) => (
              <span key={variant}>
                <RollingNumber
                  animateOnMount={animateOnMount}
                  formatOptions={formatOptions}
                  value={value}
                  variant={variant}
                />
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onPress={() => setNumber((value) => value + 1)}>
          Add 1
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => setNumber((value) => Math.max(0, value - 1))}
        >
          Subtract 1
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => setNumber(Math.floor(Math.random() * 1000))}
        >
          Random
        </Button>
        <Button size="sm" variant="ghost" onPress={() => setReplays((count) => count + 1)}>
          Replay
        </Button>
      </div>
    </div>
  );
}

export const Variants: Story = {render: (args) => <VariantsExample {...args} />};

/** Each digit is a slot: pass any look through `className`, and treat symbols differently. */
export const CustomParts: Story = {
  args: {value: 88.5},
  render: (args) => (
    <span className="text-4xl font-bold">
      <RollingNumber {...args} className="gap-1" formatOptions={money}>
        {(part) =>
          part.type === "digit" ? (
            <RollingNumber.Digit
              className={
                part.source === "fraction"
                  ? "text-xl text-muted"
                  : "rounded-lg bg-accent px-2 py-1 text-accent-foreground"
              }
            />
          ) : (
            <RollingNumber.Symbol className="text-xl text-muted" />
          )
        }
      </RollingNumber>
    </span>
  ),
};

/** `RollingNumber.Digit` takes a function that draws each digit. */
export const CustomDigits: Story = {
  args: {value: 28},
  render: (args) => (
    <span className="text-6xl font-black">
      <RollingNumber {...args}>
        {(part) =>
          part.type === "digit" ? (
            <RollingNumber.Digit>
              {(digit) => (
                <svg className="h-[1em] w-[0.8em]" viewBox="0 0 80 100">
                  <rect fill={`hsl(${digit * 36} 65% 38%)`} height="100" rx="18" width="72" x="4" />
                  <text className="fill-white text-[70px]" textAnchor="middle" x="40" y="75">
                    {digit}
                  </text>
                </svg>
              )}
            </RollingNumber.Digit>
          ) : (
            <RollingNumber.Symbol />
          )
        }
      </RollingNumber>
    </span>
  ),
};

/** Pace and direction are CSS variables, set here or on any ancestor. */
export const Motion: Story = {
  args: {value: 777, variant: "boxed"},
  render: (args) => (
    <span
      className="text-4xl font-semibold"
      style={
        {
          "--rolling-number-direction": -1,
          "--rolling-number-duration": "2s",
          "--rolling-number-stagger": "250ms",
        } as CSSProperties
      }
    >
      <RollingNumber {...args} />
    </span>
  ),
};

/** Sits on the text baseline and takes its size and colour from the sentence. */
export const InText: Story = {
  args: {value: 12},
  render: (args) => (
    <p className="text-lg text-foreground">
      You have <RollingNumber {...args} className="font-semibold text-accent" /> free spins left
    </p>
  ),
};
