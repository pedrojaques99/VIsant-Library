"use client";

/** POINT, aprovada no lab (2026-11-11-point): a peça sozinha, como nasceu lá. */

import { Point } from "../../../registry/visant/ui/point";
import type { DemoProps } from "../catalog";

export default function PointDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <Point core={core} />
      </div>
    </div>
  );
}
