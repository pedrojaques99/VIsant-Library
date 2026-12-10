"use client";

/**
 * O quadro é HTML que o app desenhou; a peça só põe o gesto. "Parado" não aceita
 * nada, pra mostrar a recusa: a coluna esmaece durante o arraste e o card volta.
 * Alt+setas move pelo teclado. O miolo é HTML puro: o Sortable move nós no DOM,
 * e o React não pode disputar esses filhos.
 */

import * as React from "react";

// A porta sem build (/e/), com o Sortable fixo em CDN, por <script type="module">: a vitrine carrega a peça
// do jeito que uma página vanilla carrega (o vite não deixa importar arquivo de public/ pelo código).
const carregar = () => {
  if (customElements.get("visant-kanban") || document.querySelector('script[src="/e/kanban.js"]')) return;
  const s = document.createElement("script"); s.type = "module"; s.src = "/e/kanban.js"; document.head.append(s);
};

const card = (id: string, titulo: string) =>
  `<button data-id="${id}" data-label="${titulo}" class="w-full rounded-md border border-border bg-card px-3 py-2 text-left text-sm">${titulo}</button>`;
const col = (chave: string, nome: string, aceita: string, cards: string[]) =>
  `<section data-col="${chave}" data-label="${nome}" data-accepts="${aceita}" class="flex min-w-0 flex-1 flex-col gap-2 rounded-lg bg-muted/40 p-2">
    <div class="px-1 text-xs uppercase tracking-wider text-muted-foreground">${nome}</div>
    <div data-list class="flex min-h-24 flex-1 flex-col gap-2">${cards.join("")}</div>
  </section>`;

const HTML = `<div class="flex h-full w-full gap-3 p-4"><visant-kanban>
  ${col("fazer", "A fazer", "*", [card("T-1", "Naming, rodada 1"), card("T-2", "Paleta terrosa"), card("T-3", "Grid do catálogo")])}
  ${col("fazendo", "Fazendo", "*", [card("T-4", "Manifesto")])}
  ${col("parado", "Parado", "", [card("T-5", "Showroom: esperando data")])}
</visant-kanban></div>`;

export default function VanillaKanbanDemo() {
  React.useEffect(carregar, []);
  return <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: HTML }} />;
}
