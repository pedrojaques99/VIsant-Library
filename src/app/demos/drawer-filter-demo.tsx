"use client";

/** GAVETA, aprovada no lab (2026-12-04-gaveteiro): a peça sozinha, como nasceu lá. */

import { DrawerFilter } from "../../../registry/visant/ui/drawer-filter";
import type { DemoProps } from "../catalog";

export default function DrawerFilterDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <DrawerFilter core={core} />
      </div>
    </div>
  );
}
