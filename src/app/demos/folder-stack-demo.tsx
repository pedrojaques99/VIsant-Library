"use client";

/** FILES, aprovada no lab (2026-11-30-pastas-v2): a peça sozinha, como nasceu lá. */

import { FolderStack } from "../../../registry/visant/ui/folder-stack";
import type { DemoProps } from "../catalog";

export default function FolderStackDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <FolderStack core={core} />
      </div>
    </div>
  );
}
