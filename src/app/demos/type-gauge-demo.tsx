"use client";

/** CORPO, aprovada no lab (2026-12-04-corpo): a peça sozinha, como nasceu lá. */

import { TypeGauge } from "../../../registry/visant/ui/type-gauge";
import type { DemoProps } from "../catalog";

export default function TypeGaugeDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <TypeGauge core={core} />
      </div>
    </div>
  );
}
