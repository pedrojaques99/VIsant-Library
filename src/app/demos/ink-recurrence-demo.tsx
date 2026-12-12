"use client";

/** TINTA, aprovada no lab (2026-12-09-tinta): a peça sozinha, como nasceu lá. */

import { InkRecurrence } from "../../../registry/visant/ui/ink-recurrence";
import type { DemoProps } from "../catalog";

export default function InkRecurrenceDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <InkRecurrence core={core} />
      </div>
    </div>
  );
}
