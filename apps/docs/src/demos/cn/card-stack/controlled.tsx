"use client";

import {CardStack} from "@sy-inc/react";
import {useState} from "react";

const offers = [
  {className: "h-56 w-56 bg-accent text-accent-foreground", name: "黑悟空", spins: 10},
  {className: "h-40 w-64 bg-success text-success-foreground", name: "麻将来了", spins: 20},
  {className: "h-52 w-44 bg-warning text-warning-foreground", name: "财富宝石", spins: 5},
];

export function Controlled() {
  const [index, setIndex] = useState(0);
  const offer = offers[index]!;

  return (
    <div className="flex w-full flex-col items-center gap-4 overflow-x-clip py-6">
      <CardStack aria-label="优惠" index={index} onIndexChange={setIndex}>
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
      <p className="text-center">
        <strong>{offer.spins} 次免费旋转</strong>
        <br />
        {offer.name}
      </p>
    </div>
  );
}
