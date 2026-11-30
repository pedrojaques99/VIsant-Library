"use client";

/** MODE, aprovada no lab (2026-11-06-teclas-modo): a peça sozinha, como nasceu lá. */

import { ModeKeys } from "../../../registry/visant/ui/mode-keys";
import type { DemoProps } from "../catalog";

export default function ModeKeysDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <ModeKeys core={core} />
      </div>
    </div>
  );
}
