"use client";

import {CardStack} from "@sy-inc/react";

const offers = [
  {className: "h-56 w-56 bg-accent text-accent-foreground", name: "Black Wukong"},
  {className: "h-40 w-64 bg-success text-success-foreground", name: "Mahjong"},
  {className: "h-52 w-44 bg-warning text-warning-foreground", name: "Fortune Gems"},
];

export function Default() {
  return (
    <div className="w-full overflow-x-clip py-6">
      <CardStack aria-label="Offers">
        <CardStack.Content>
          {offers.map(({className, name}) => (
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
}
