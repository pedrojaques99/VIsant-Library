"use client";

/** FIO, aprovada no lab (2026-12-02-fio): a peça sozinha, como nasceu lá. */

import { AlertWire } from "../../../registry/visant/ui/alert-wire";
import type { DemoProps } from "../catalog";

export default function AlertWireDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <AlertWire core={core} />
      </div>
    </div>
  );
}
