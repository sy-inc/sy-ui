"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function CustomParts() {
  const [value, setValue] = useState(88.5);

  return (
    <div className="flex flex-col items-center gap-6">
      <span className="text-4xl font-bold">
        <RollingNumber
          className="gap-1"
          formatOptions={{currency: "USD", style: "currency"}}
          value={value}
        >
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
      <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 12.75)}>
        Update
      </Button>
    </div>
  );
}
