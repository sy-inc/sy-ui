"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function Format() {
  const [value, setValue] = useState(8);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="grid grid-cols-[auto_auto] items-center gap-x-8 gap-y-4 text-2xl font-semibold">
        <span className="text-sm font-normal text-muted">Two digits</span>
        <RollingNumber formatOptions={{minimumIntegerDigits: 2}} value={value} />
        <span className="text-sm font-normal text-muted">Currency</span>
        <RollingNumber
          formatOptions={{currency: "USD", style: "currency"}}
          value={value * 137.25}
        />
        <span className="text-sm font-normal text-muted">Percent</span>
        <RollingNumber
          formatOptions={{minimumFractionDigits: 1, style: "percent"}}
          value={value / 80}
        />
      </div>
      <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 1)}>
        Add 1
      </Button>
    </div>
  );
}
