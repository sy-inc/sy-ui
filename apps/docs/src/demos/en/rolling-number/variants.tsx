"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function Variants() {
  const [value, setValue] = useState(1289);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="grid grid-cols-[auto_auto] items-center gap-x-8 gap-y-4 text-3xl font-semibold">
        <span className="text-sm font-normal text-muted">plain</span>
        <RollingNumber value={value} />
        <span className="text-sm font-normal text-muted">boxed</span>
        <RollingNumber value={value} variant="boxed" />
      </div>
      <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 137)}>
        Update
      </Button>
    </div>
  );
}
