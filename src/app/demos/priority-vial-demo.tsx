"use client";

/** PRIORIDADE, aprovada no lab (2026-11-30-prioridade): a peça sozinha, como nasceu lá. */

import { PriorityVial } from "../../../registry/visant/ui/priority-vial";
import type { DemoProps } from "../catalog";

export default function PriorityVialDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <PriorityVial core={core} />
      </div>
    </div>
  );
}
