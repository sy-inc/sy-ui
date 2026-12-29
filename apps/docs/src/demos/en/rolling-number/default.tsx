"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function Default() {
  const [value, setValue] = useState(98);

  return (
    <div className="flex flex-col items-center gap-6">
      <span className="text-4xl font-semibold">
        <RollingNumber value={value} />
      </span>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onPress={() => setValue((current) => current - 1)}>
          Subtract 1
        </Button>
        <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 1)}>
          Add 1
        </Button>
      </div>
    </div>
  );
}
