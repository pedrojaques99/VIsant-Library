"use client";

/** DETENT, aprovada no lab (2026-12-09-detent-v2): a peça sozinha, como nasceu lá. */

import { DetentSpeed } from "../../../registry/visant/ui/detent-speed";
import type { DemoProps } from "../catalog";

export default function DetentSpeedDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <DetentSpeed core={core} />
      </div>
    </div>
  );
}
