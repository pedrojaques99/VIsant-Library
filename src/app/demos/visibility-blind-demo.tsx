"use client";

/** LOUVER, aprovada no lab (2026-12-03-louver-v2): a peça sozinha, como nasceu lá. */

import { VisibilityBlind } from "../../../registry/visant/ui/visibility-blind";
import type { DemoProps } from "../catalog";

export default function VisibilityBlindDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <VisibilityBlind core={core} />
      </div>
    </div>
  );
}
