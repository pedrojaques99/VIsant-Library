"use client";

/** TIPO, aprovada no lab (2026-12-02-tipo): a peça sozinha, como nasceu lá. */

import { TypeBlocks } from "../../../registry/visant/ui/type-blocks";
import type { DemoProps } from "../catalog";

export default function TypeBlocksDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <TypeBlocks core={core} />
      </div>
    </div>
  );
}
