"use client";

/** INDICE, aprovada no lab (2026-12-03-indice): a peça sozinha, como nasceu lá. */

import { NoteIndex } from "../../../registry/visant/ui/note-index";
import type { DemoProps } from "../catalog";

export default function NoteIndexDemo({ core }: DemoProps) {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-full w-full">
        <NoteIndex core={core} />
      </div>
    </div>
  );
}
