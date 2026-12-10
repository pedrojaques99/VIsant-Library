# @visant/ui sem React: trilha vanilla do registry

**10/12/2026. Primeira peça feita: `<visant-segmented>` (branch local `feat/vanilla-segmented`, sem push).**

## Status

- `registry/visant/vanilla/segmented.js`: custom element **sem dependência**. Melhora os `<button>` que já estão no HTML (ícone, contador, texto traduzido ficam), polegar medido que anda por `transform`, fio entre vizinhos, roving tabindex, `change` cancelável (modo controlado), animações slide/spring/stretch/fade, CSS em `:where()` (especificidade zero, o app sobrescreve).
- `scripts/vanilla-e.mjs`: gera `public/e/<nome>.js` (porta sem build), trocando `from "lit"` por versão fixa em CDN quando a peça usar Lit.
- `lab/vanilla-segmented.html`: demo em HTML puro. Verificado no Chromium: polegar no botão ativo após clique e setas, Home, tabindex 0/-1, contador preservado, zero erro.
- **Falta:** item no `registry.json` + demo na vitrine (as checagens `catalog-check`/`deps-check` leem o registry; entra junto com a vitrine), publicar `/e/`, e o Atlas trocar a cópia à mão pela peça.

## Decisão que mudou o plano

**Lit só onde a peça desenha dados.** Segmented, selo e tooltip *melhoram* HTML que já existe: custom element puro, zero dependência, e funcionam sem JS. Kanban e toast-stack *renderizam* listas a partir de dados: aí entra Lit. A pergunta pra cada peça nova é "ela recebe HTML ou recebe dados?".

## Por que

O registry tem 220 peças, todas React. Projeto sem build (o Visant Atlas é um HTML só, open source, roda com `node server.mjs`) não consegue instalar nenhuma. Na prática eu reimplemento a anatomia à mão: o segmented-control do Atlas já é uma cópia vanilla da pílula, e o toast e o kanban seriam as próximas. Cópia à mão diverge da peça oficial no primeiro ajuste.

A meta é que uma peça repetitiva de trabalho (pílula, toast, selo de aviso, kanban, pilha de responsáveis) exista **uma vez** e sirva HTML puro e React.

## Opções encontradas (antes de fazer à mão)

| Opção | O que é | Ganha | Custa |
|---|---|---|---|
| **A. Web Components com Lit** | cada peça vira um `<visant-kanban>`; Lit (Google, ~5 kB) cuida do render e do estado reativo | funciona em HTML puro, React 19 (que aceita custom elements nativamente), Vue, Svelte; Shadow DOM opcional; padrão da web, não moda | segunda implementação das peças escolhidas; tokens via CSS vars atravessando o shadow (resolvido com `::part` ou light DOM) |
| **B. Núcleo headless (Zag.js) + adaptadores** | a lógica vira máquina de estado (Zag, base do Ark UI); React e vanilla viram casca fina | uma lógica só, de verdade | refatorar as peças React existentes por dentro; Zag não cobre kanban |
| **C. Custom elements sem biblioteca** | `class extends HTMLElement` à mão | zero dependência | reinventa o que o Lit já resolve (render, atributos, ciclo); só vale pra peça trivial |

O comportamento pesado também tem biblioteca validada em vez de escrever:

- **arrastar e soltar:** Pragmatic drag and drop (Atlassian, vanilla, núcleo ~4,7 kB, usado no Jira/Trello) ou SortableJS. O kanban React usa dnd-kit, que é só React.
- **animação:** `motion` já está no registry e tem API vanilla (`animate`), com os mesmos tokens de duração e easing.

## Recomendação: A, só nas peças de trabalho repetitivas

Começar pequeno, pelas peças que o Atlas já precisa e que se repetem em todo app interno:

1. `segmented-control` → `<visant-segmented>` (trilho + pílula que desliza; só `transform` anima)
2. `toast-stack` → `<visant-toast-stack>` (o carregando que vira feito no lugar)
3. selo de aviso compacto → `<visant-badge>` (ícone + número, tom translúcido; regra 18 do taste)
4. `assignee-stack` → `<visant-assignees>`
5. `kanban` → `<visant-kanban>` com Pragmatic DnD: reordenar, mover entre colunas, pouso, `move` como evento DOM

Regras da trilha:

- **Os mesmos tokens.** A peça lê `--r-control`, `--e-raised`, `--ease-out`, `--dur-base` do `theme-visant`; trocar o tema troca a peça, nos dois mundos.
- **Eventos DOM, não callbacks.** `kanban.addEventListener("visant-move", ...)` em vez de `onMove`; React 19 escuta igual.
- **Duas portas de instalação.** (a) item `registry:file` no mesmo `registry.json`, pra quem usa `npx shadcn add`; (b) ESM pronto em `ui.visantlabs.com/e/<nome>.js`, pra página sem build carregar com um `<script type="module">`.
- **Sem segunda verdade visual.** A ficha `/r/<nome>.md` ganha a seção "HTML puro"; o portão de cada peça roda nas duas versões (Playwright nos dois demos).

## O que fica de fora

- As outras ~215 peças. Vitrine, marketing e vintage seguem React; só entra na trilha o que for repetitivo em ferramenta de trabalho.
- Reescrever peça React existente por dentro (opção B). Se a trilha vanilla provar valor, a React pode virar casca do custom element depois, peça por peça.

## Primeiro passo, se aprovado

`<visant-segmented>` (a menor), consumido pelo Atlas no lugar da cópia à mão. Se o Atlas trocar a cópia pela peça sem regressão visual (screenshot antes/depois), seguem toast e kanban.
