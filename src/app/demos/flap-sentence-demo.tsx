"use client";

/** FRASE, aprovada no lab (2026-11-30-frase): a peça sozinha, como nasceu lá. */

import { FlapSentence } from "../../../registry/visant/ui/flap-sentence";
import type { DemoProps } from "../catalog";

export default function FlapSentenceDemo({ core }: DemoProps) {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <FlapSentence core={core} />
      </div>
    </div>
  );
}
