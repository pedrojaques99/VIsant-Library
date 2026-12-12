"use client";

/** VIDRO, aprovada no lab (2026-12-10-vidro): a peça sozinha, como nasceu lá. */

import { PrivacyGlass } from "../../../registry/visant/ui/privacy-glass";
import type { DemoProps } from "../catalog";

export default function PrivacyGlassDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <PrivacyGlass core={core} />
      </div>
    </div>
  );
}
