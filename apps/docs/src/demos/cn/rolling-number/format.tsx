"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function Format() {
  const [value, setValue] = useState(8);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="grid grid-cols-[auto_auto] items-center gap-x-8 gap-y-4 text-2xl font-semibold">
        <span className="text-sm font-normal text-muted">固定两位</span>
        <RollingNumber formatOptions={{minimumIntegerDigits: 2}} value={value} />
        <span className="text-sm font-normal text-muted">货币</span>
        <RollingNumber
          formatOptions={{currency: "CNY", style: "currency"}}
          value={value * 137.25}
        />
        <span className="text-sm font-normal text-muted">百分比</span>
        <RollingNumber
          formatOptions={{minimumFractionDigits: 1, style: "percent"}}
          value={value / 80}
        />
      </div>
      <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 1)}>
        加 1
      </Button>
    </div>
  );
}
