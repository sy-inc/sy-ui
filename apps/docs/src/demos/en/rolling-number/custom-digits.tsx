"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function CustomDigits() {
  const [value, setValue] = useState(28);

  return (
    <div className="flex flex-col items-center gap-6">
      <span className="text-6xl">
        <RollingNumber value={value}>
          {(part) =>
            part.type === "digit" ? (
              <RollingNumber.Digit>
                {(digit) => (
                  <span
                    className="block h-[1em] w-[0.8em]"
                    style={{
                      background: `url(/images/rolling-number-digits.svg) ${(digit * 100) / 9}% 0 / 1000% 100%`,
                    }}
                  />
                )}
              </RollingNumber.Digit>
            ) : (
              <RollingNumber.Symbol />
            )
          }
        </RollingNumber>
      </span>
      <Button size="sm" variant="secondary" onPress={() => setValue((current) => current + 7)}>
        Update
      </Button>
    </div>
  );
}
