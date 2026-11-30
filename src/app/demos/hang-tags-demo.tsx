"use client";

/** ETIQUETAS, aprovada no lab (2026-11-30-etiquetas): a peça sozinha, como nasceu lá. */

import { HangTags } from "../../../registry/visant/ui/hang-tags";
import type { DemoProps } from "../catalog";

export default function HangTagsDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <HangTags core={core} />
      </div>
    </div>
  );
}
