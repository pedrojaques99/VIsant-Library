"use client";

/** LEQUE, aprovada no lab (2026-11-30-leque): a peça sozinha, como nasceu lá. */

import { SwatchFan } from "../../../registry/visant/ui/swatch-fan";
import type { DemoProps } from "../catalog";

export default function SwatchFanDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <SwatchFan core={core} />
      </div>
    </div>
  );
}
