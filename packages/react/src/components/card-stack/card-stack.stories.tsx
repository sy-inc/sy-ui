import type {CardStackProps} from "./index";
import type {Meta, StoryObj} from "@storybook/react";

import {useState} from "react";

import {Button} from "../button";

import {CardStack} from "./index";

const meta = {
  title: "Components/CardStack",
  component: CardStack,
  parameters: {layout: "centered"},
  argTypes: {
    children: {control: false},
    defaultIndex: {control: "number"},
    index: {control: false},
  },
} satisfies Meta<typeof CardStack>;

export default meta;
type Story = StoryObj<typeof meta>;

const offers = [
  {className: "h-56 w-56 bg-accent text-accent-foreground", name: "Black Wukong", spins: 10},
  {className: "h-40 w-64 bg-success text-success-foreground", name: "Mahjong", spins: 20},
  {className: "h-52 w-44 bg-warning text-warning-foreground", name: "Fortune Gems", spins: 5},
  {className: "h-56 w-56 bg-danger text-danger-foreground", name: "Lucky Seven", spins: 8},
  {className: "h-40 w-64 bg-default text-default-foreground", name: "Gold Rush", spins: 15},
];

const Pile = ({count = 3, ...props}: CardStackProps & {count?: number}) => (
  // The thrown card leaves the pile sideways; the clip keeps it from widening the page.
  <div className="w-[min(24rem,calc(100vw-2rem))] overflow-x-clip py-6">
    <CardStack aria-label="Offers" {...props}>
      <CardStack.Content>
        {offers.slice(0, count).map(({className, name}) => (
          <CardStack.Item key={name}>
            <div
              className={`flex items-center justify-center rounded-3xl border-4 border-white text-lg font-semibold shadow-lg ${className}`}
            >
              {name}
            </div>
          </CardStack.Item>
        ))}
      </CardStack.Content>
      <CardStack.Dots />
    </CardStack>
  </div>
);

export const Default: Story = {render: (args) => <Pile {...args} />};

export const TwoCards: Story = {render: (args) => <Pile count={2} {...args} />};

export const SingleCard: Story = {render: (args) => <Pile count={1} {...args} />};

export const MoreThanThree: Story = {render: (args) => <Pile count={5} {...args} />};

const ControlledExample = () => {
  const [index, setIndex] = useState(0);
  const {name, spins} = offers[index]!;

  return (
    <div className="flex flex-col items-center gap-4">
      <Pile index={index} onIndexChange={setIndex} />
      <p className="text-center">
        <strong>{spins} free spins</strong>
        <br />
        {name}
      </p>
      <Button size="sm" variant="secondary" onPress={() => setIndex(0)}>
        Back to the first
      </Button>
    </div>
  );
};

export const Controlled: Story = {render: () => <ControlledExample />};
