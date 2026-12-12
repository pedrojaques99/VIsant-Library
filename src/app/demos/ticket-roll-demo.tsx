"use client";

/** BILHETE, aprovada no lab (2026-12-10-bilhete): a peça sozinha, como nasceu lá. */

import { TicketRoll } from "../../../registry/visant/ui/ticket-roll";
import type { DemoProps } from "../catalog";

export default function TicketRollDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <TicketRoll core={core} />
      </div>
    </div>
  );
}
