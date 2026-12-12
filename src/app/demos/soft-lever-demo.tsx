"use client";

/** TOGGLE, aprovada no lab (2026-12-10-toggle-v2): a peça sozinha, como nasceu lá. */

import { SoftLever } from "../../../registry/visant/ui/soft-lever";
import type { DemoProps } from "../catalog";

export default function SoftLeverDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <SoftLever core={core} />
      </div>
    </div>
  );
}
