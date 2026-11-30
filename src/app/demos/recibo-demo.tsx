"use client";

/** RECIBO, aprovada no lab (2026-11-11-recibo): a peça sozinha, como nasceu lá. */

import { Recibo } from "../../../registry/visant/ui/recibo";
import type { DemoProps } from "../catalog";

export default function ReciboDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <Recibo core={core} />
      </div>
    </div>
  );
}
