"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function Motion() {
  const [value, setValue] = useState(120);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="grid grid-cols-[auto_auto] items-center gap-x-8 gap-y-4 text-3xl font-semibold">
        <span className="text-sm font-normal text-muted">Default</span>
        <RollingNumber value={value} />
        <span className="text-sm font-normal text-muted">Slower, rolls up</span>
        <RollingNumber
          className="[--rolling-number-direction:-1] [--rolling-number-duration:2s]"
          value={value}
        />
      </div>
      <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 34)}>
        Update
      </Button>
    </div>
  );
}
