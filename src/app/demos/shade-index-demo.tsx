"use client";

/** TOM, aprovada no lab (2026-12-09-tom): a peça sozinha, como nasceu lá. */

import { ShadeIndex } from "../../../registry/visant/ui/shade-index";
import type { DemoProps } from "../catalog";

export default function ShadeIndexDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <ShadeIndex core={core} />
      </div>
    </div>
  );
}
