"use client";

import {CardStack} from "@sy-inc/react";

const offers = [
  {className: "h-56 w-56 bg-accent text-accent-foreground", name: "黑悟空"},
  {className: "h-40 w-64 bg-success text-success-foreground", name: "麻将来了"},
  {className: "h-52 w-44 bg-warning text-warning-foreground", name: "财富宝石"},
];

export function Default() {
  return (
    <div className="w-full overflow-x-clip py-6">
      <CardStack aria-label="优惠">
        <CardStack.Content nextLabel="下一张">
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
