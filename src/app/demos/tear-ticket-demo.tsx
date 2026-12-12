"use client";

/** STUB, aprovada no lab (2026-12-04-canhoto-v2): a peça sozinha, como nasceu lá. */

import { TearTicket } from "../../../registry/visant/ui/tear-ticket";
import type { DemoProps } from "../catalog";

export default function TearTicketDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <TearTicket core={core} />
      </div>
    </div>
  );
}
