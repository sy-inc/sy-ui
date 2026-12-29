"use client";

import {Button, RollingNumber} from "@sy-inc/react";
import {useState} from "react";

export function AnimateOnMount() {
  const [replays, setReplays] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6">
      <span className="text-4xl font-semibold">
        <RollingNumber key={replays} animateOnMount value={2580} variant="boxed" />
      </span>
      <Button size="sm" variant="secondary" onPress={() => setReplays((count) => count + 1)}>
        Replay
      </Button>
    </div>
  );
}
