"use client";

/** FRASE, aprovada no lab (2026-11-30-frase): a peça sozinha, como nasceu lá. */

import { FlapSentence } from "../../../registry/visant/ui/flap-sentence";

export default function FlapSentenceDemo() {
  return (
    <div className="flex h-full w-full flex-col justify-center">
      <div className="w-full">
        <FlapSentence />
      </div>
    </div>
  );
}
