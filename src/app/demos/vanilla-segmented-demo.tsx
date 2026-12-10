"use client";

/**
 * A peça veste botões que já existem: aqui o HTML entra pronto (ícone e contador
 * inclusos), como numa página sem framework. O React só monta a casca; o miolo é
 * HTML puro, porque a peça mexe nos filhos e o React não pode disputar com ela.
 */

import * as React from "react";

import "../../../registry/visant/vanilla/segmented.js";

const HTML = `<visant-segmented value="grade" aria-label="Visão">
  <button value="grade">Grade</button>
  <button value="lista">Lista</button>
  <button value="quadro">Quadro</button>
  <button value="demandas">Demandas <b style="font:600 11px/1 inherit;padding:2px 5px;border-radius:99px;background:#ff5c5c;color:#fff">11</b></button>
</visant-segmented>`;

export default function VanillaSegmentedDemo() {
  return <div className="flex h-full w-full items-center justify-center p-6" dangerouslySetInnerHTML={{ __html: HTML }} />;
}
