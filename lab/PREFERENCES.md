# Interaction lab: preferences

The memory of the lab. Every keep and every discard lands here with a reason, so
the next generator run learns the taste instead of guessing it. Read this before
inventing anything (see `RULES.md`, "The run").

The owner's "Aprovar" / "Descartar" on `/lab?admin` land here through
`pnpm lab:sync` on the next daily run, as do `pnpm lab:keep <id> "why"` and `pnpm lab:discard <id> "why"`
locally. The taste block below is generated from the numbers; write by hand only outside it.

## Standing rules from the owner (2026-11-09)

- **Objeto físico + função real de interface (os dois juntos):** todo card precisa ser uma peça física com presença tátil e resolver uma ação óbvia de UI (confirmar, arquivar, trancar, trocar modo, navegar, filtrar) que qualquer pessoa entende em 2 segundos sem ler a dica.
- **Zero vetor chapado ou form padrão:** proibido SVG 2D cru (palitos e bolinhas lisas como no `governor`) e proibido empilhar barrinhas cinzas com cara de formulário (`alcance`). Exige luz, sombra projetada e relevo que reagem ao gesto + textura/grain/profundidade de superfície.
- **Zero caso de uso inventado:** nunca inventar métrica ou mecânica forçada (como escolher plano medindo "% de folga" num paquímetro, ou regulador de máquina a vapor que não controla nada real). Use tanto ações de decisão/confirmação (Canhoto, Fechar posição) quanto navegação/filtro/troca de estado (Pastas, Fuso, Teclas de modo), desde que o caso de uso exista de verdade num SaaS ou site.

## Standing rule from the owner (2026-11-11): nível hardware, nunca SVG porco

- Recusados por isso: `iris` (lâminas = triângulos SVG chapados) e `encaixe` (dois blocos SVG com zigue-zague e listras).
- A régua são peças de hardware de alto nível: tecla esc/F1 num poço rebaixado com aro, knob de plugin de áudio com anel e marcas, skins metálicas de player dos anos 2000.
- Construir o objeto em camadas de DOM/CSS: aro (bezel) → poço rebaixado (sombra interna) → peça (gradiente de material, face côncava, chanfro claro em cima e escuro embaixo) → sombras externas em 2 ou 3 camadas (contato + longa e suave) → reflexo especular que se move com o gesto.
- SVG só para detalhe fino (marcas de escala, ícone), nunca para o corpo do objeto.

## What the taste looks like so far

<!-- lab:taste (written by pnpm lab:sync; edits here are overwritten) -->
- 34 de 57 aprovados até aqui.
- Gosta de scroll (input, 8/10) e pointer (input, 9/12).
- Rejeita optics (family, 0/2) e bold (intensity, 0/2).
- O que mais aprova: "sem propósito" (2×).
- O que mais derruba: "sem propósito" (4×).

| dimensão | valor | kept | discarded | taxa (Beta 1,1) |
|---|---|---|---|---|
| input | scroll | 8 | 2 | 75% |
| input | pointer | 9 | 3 | 71% |
| input | drag | 12 | 7 | 62% |
| input | tilt | 3 | 5 | 40% |
| input | press | 2 | 6 | 30% |
| family | typography | 8 | 3 | 69% |
| family | light | 5 | 2 | 67% |
| family | material | 8 | 4 | 64% |
| family | mechanical | 9 | 6 | 59% |
| family | fluid | 2 | 2 | 50% |
| family | ink-print | 1 | 2 | 40% |
| family | other | 1 | 2 | 40% |
| family | optics | 0 | 2 | 25% |
| intensity | subtle | 23 | 13 | 63% |
| intensity | medium | 11 | 8 | 57% |
| intensity | bold | 0 | 2 | 25% |
| response | snap | 21 | 9 | 69% |
| response | spring | 11 | 11 | 50% |
| response | inertia | 2 | 2 | 50% |
| response | direct | 0 | 1 | 33% |

Motivos ao aprovar: sem propósito 2, já vi 1, lindo 1, óbvio 1, surpreendente 1, útil 1. Ao descartar: sem propósito 4, confuso 1, já vi 1, lento demais 1.
Fontes: behance/graphic-design 1/1 (67%), lab 18/29 (61%), behance/ui-ux 15/27 (55%).
<!-- /lab:taste -->

## Prontos pra colher

Components the owner approved on `/lab`. Approval promotes: `lab:sync` moves each
one into `registry/` with `lab:promote` (one file per piece, lab/RULES.md).

<!-- lab:colher (written by pnpm lab:sync) -->
- `2026-11-01-fechar-posicao` · Fechar posição · @visant/detent-slider · https://www.behance.net/gallery/239914091/CFI
- `2026-11-01-arranjo` · Arranjo · @visant/word-dial · https://www.behance.net/gallery/248693823/AYNI-Andean-Boutique-Hotel
- `2026-11-04-perfil-rota` · Perfil de rota · @visant/route-profile · https://www.behance.net/gallery/236308597/TheTrail-App-Travel-Dashboard-UX-UI-Design
- `2026-11-07-pastas` · Pastas · @visant/folder-tabs · https://www.behance.net/gallery/257301831/Mosbys-Files
- `2026-11-05-fuso` · Leitor de fuso · @visant/zone-reader · https://www.behance.net/gallery/257630935/Artemii-Lebedev-Portfolio-26
- `2026-11-06-teclas-modo` · Teclas de modo · @visant/mode-keys · https://www.behance.net/gallery/230911983/Solithic-Energy-SaaS-Dashboard-UX-UI-Design
- `2026-11-08-canhoto` · Canhoto · @visant/ticket-stub · https://www.behance.net/gallery/257768777/Chande-Bootcamp-2026
- `2026-11-11-recibo` · Recibo · @visant/recibo · https://www.behance.net/gallery/256295889/Budgetly-Personal-Financial-App-Assistant-(UX-Case)
- `2026-11-30-frase` · Frase de agendamento · @visant/flap-sentence · https://www.behance.net/gallery/258198621/Zello-Real-Estate-Website-Design
- `2026-11-30-etiquetas` · Etiquetas de categoria · @visant/hang-tags · https://www.behance.net/gallery/258140599/Freshmart-Grocery-Shopping-Orbix-Studio-Web-app
- `2026-11-30-pastas-v2` · Pastas v2 · @visant/folder-stack · https://www.behance.net/gallery/257301831/Mosbys-Files
- `2026-12-10-vidro` · Vidro · lab/components/2026-12-10-vidro.tsx (a promover) · https://www.behance.net/gallery/259307053/UXUI-Design-for-Vyra-AI-Powered-Health-platform
- `2026-12-04-gaveteiro` · Gaveteiro · lab/components/2026-12-04-gaveteiro.tsx (a promover) · https://www.behance.net/gallery/235797563/Ikon-Living-Website
- `2026-12-04-canhoto-v2` · Canhoto v2 · lab/components/2026-12-04-canhoto-v2.tsx (a promover) · https://www.behance.net/gallery/257768777/Chande-Bootcamp-2026
- `2026-12-02-fio` · Fio de alerta · lab/components/2026-12-02-fio.tsx (a promover) · https://www.behance.net/gallery/257937121/Healthcare-App-Patient-Dashboard-Healthtech-Branding
- `2026-12-09-tom` · Tom · lab/components/2026-12-09-tom.tsx (a promover) · https://www.behance.net/gallery/258646447/Bulle-Lip-Cheek-Objects2305
<!-- /lab:colher -->

## Log

<!-- lab:log (newest last, one line per decision; written by scripts/lab.mjs) -->
- 2026-11-04 · discarded · `2026-11-01-herbario` · mt slop de ia, mt informação inútil · via /lab
- 2026-11-04 · kept · `2026-11-01-fechar-posicao` · bom mas o fundo ficou ruim, e ta um colorido feio, conseguimos melhorar e limpar? · via /lab
- 2026-11-04 · discarded · `2026-11-01-trilha` · inútil e mt slop de ia, não serve pro catálogo · via /lab
- 2026-11-04 · kept · `2026-11-01-arranjo` · a ideia é legla, mas as cores são slop, e poderia ter uma forma menos blocada pra apenas 4 caracters? tenta escrever visant e faça ser nível visant · via /lab
- 2026-11-04 · kept · `2026-11-04-perfil-rota` · tem mt label aparecendo , limpar · via /lab
- 2026-11-04 · kept · `2026-10-29-compass` · poderia ser com efeitos de profundidado ou perspectiva interativar com hover, pra dar um movimento e profundidade pro componente · via /lab
- 2026-11-04 · discarded · `2026-10-29-loupe` · mt obvio · via /lab
- 2026-11-04 · kept · `2026-10-29-level` · cópia descancarada, pense numa forma mais shader fluida drip de fazer isso, minimal e elegante · via /lab
- 2026-11-04 · kept · `2026-10-30-ratchet` · dahora, mas faltou ivda, tem como ser mais metálico a saw? ou dar mais vida ao vetor · via /lab
- 2026-11-04 · discarded · `2026-10-31-stamp` · paia · via /lab
- 2026-11-04 · discarded · `2026-11-01-shutter` · paia · via /lab
- 2026-11-04 · kept · `2026-11-04-raking` · esse ficou foda, add mais textura, grain etc, pra dar mais vida e organicidade · via /lab
- 2026-11-07 · kept · `2026-11-07-pastas` · dahora, poderia ter mais respiro visual e melhorar a emenda dos shapes pra ficar mais arredondado e suave · via /lab
- 2026-11-07 · kept · `2026-11-05-fuso` · tá massa, poderia ter mais umas opcoes de layout tipo numero / list - e ux de dragg vertical scroll · via /lab
- 2026-11-07 · kept · `2026-11-06-teclas-modo` · seria massa se mudasse o tema levemente conforme a opcao · via /lab
- 2026-11-07 · kept · `2026-11-07-louver` · meio inutil, mas ta dahora o conceito, poderia ter mais profundidade · via /lab
- 2026-11-08 · kept · `2026-11-08-canhoto` · precisa melhorar a animacao de rasgando, e ter feedback visual depois de rasgar - deixe mais burilado e refinado no design end to end · via /lab
- 2026-11-08 · kept · `2026-11-08-detent` · dahora a ideia, mas precisa melhorar a animacao e birular o design end to end, principalemnte da bolinha de metal q ta mt cru e nao ˜gira~ ainda, mt fake e nao fliuido · via /lab
- 2026-11-09 · discarded · `2026-11-09-governor` · visual chapado/vetor cru (dois palitos e bolinhas 2D sem 3D/textura), gesto desconectado da resposta e metáfora abstrata sem função real em UI
- 2026-11-09 · discarded · `2026-11-09-alcance` · visual sem graça com cara de form padrão (barrinhas cinzas empilhadas sem presença de objeto físico) e caso de uso forçado (ninguém escolhe plano medindo folga num paquímetro)
- 2026-11-10 · discarded · `2026-11-09-despacho` · esse já tem po, faz outro · via /lab
- 2026-11-10 · kept · `2026-11-09-toggle` · precisa ser mais minimal, suave, tem mt linha e ta meio tosco · via /lab
- 2026-11-11 · discarded · `2026-11-10-iris` · svg mt porco: lâminas em triângulo chapado, nada de nível hardware
- 2026-11-11 · discarded · `2026-11-10-encaixe` · svg mt porco: blocos chapados com listras, nada de nível hardware
- 2026-11-11 · promoted · `2026-11-07-louver` → registry `louver`
- 2026-11-11 · promoted · `2026-11-08-detent` → registry `detent-tray`
- 2026-11-11 · promoted · `2026-11-09-toggle` → registry `toggle-lever`
- 2026-11-11 · promoted · `2026-11-05-fuso` → registry `zone-reader`
- 2026-11-11 · promoted · `2026-11-06-teclas-modo` → registry `mode-keys`
- 2026-11-11 · promoted · `2026-11-07-pastas` → registry `folder-tabs`
- 2026-11-11 · promoted · `2026-11-08-canhoto` → registry `ticket-stub`
- 2026-11-11 · dedup · os 7 aprovados de 04/11 (compass, level, ratchet, raking, arranjo, fechar-posicao, perfil-rota) saem de lab/: a versão do registry é a única (estilo lab no catálogo)
- 2026-11-30 · discarded · `2026-11-30-triagem` · sem propósito, lento demais, confuso · slop · via /lab
- 2026-11-30 · discarded · `2026-11-14-prumo` · sem propósito · via /lab
- 2026-11-30 · discarded · `2026-11-12-mercury` · (sem motivo) · via /lab
- 2026-11-30 · kept · `2026-11-11-point` · lindo · via /lab
- 2026-11-30 · discarded · `2026-11-06-drip` · sem propósito · slop, horrível · via /lab
- 2026-11-30 · discarded · `2026-11-05-sway` · sem propósito · sl,op horrível · via /lab
- 2026-11-30 · kept · `2026-11-11-recibo` · Esse ficou massa · via /lab
- 2026-11-30 · discarded · `2026-11-12-trena` · Ficou quase bom, reescrever · via /lab
- 2026-11-30 · discarded · `2026-11-14-tambor` · tendi nada, mt coisa pra pouco espaço · via /lab
- 2026-11-30 · kept · `2026-11-30-frase` · quase bom, reescreva pra ficar mais interativo · via /lab
- 2026-11-30 · kept · `2026-11-30-etiquetas` · (sem motivo) · via /lab
- 2026-11-30 · kept · `2026-11-30-prioridade` · dahora ein · via /lab
- 2026-11-30 · promoted · `2026-11-11-point` → registry `point`
- 2026-11-30 · promoted · `2026-11-30-prioridade` → registry `priority-vial`
- 2026-11-30 · promoted · `2026-11-11-recibo` → registry `recibo`
- 2026-11-30 · promoted · `2026-11-30-etiquetas` → registry `hang-tags`
- 2026-11-30 · promoted · `2026-11-30-frase` → registry `flap-sentence`
- 2026-11-30 · lição · pedidos repetidos em 2+ peças: "mais profundidade/vida/textura" (compass, louver, ratchet, raking) e "limpar/menos label/mais minimal" (perfil-rota, toggle, fechar-posicao). Peça nova já nasce com profundidade que reage ao gesto e no máximo um rótulo; nada de cor decorativa.
- 2026-11-30 · kept · `2026-11-30-leque` · precisa de movimento, abrir e fechar o leque, click and drop · via /lab
- 2026-11-30 · discarded · `2026-11-30-dinamometro` · ficou slop · via /lab
- 2026-11-30 · kept · `2026-11-30-pastas-v2` · precisa refinar a animacao e diminuir drop shadow · via /lab
- 2026-12-01 · promoted · `2026-11-30-leque` → registry `swatch-fan`
- 2026-12-01 · promoted · `2026-11-30-pastas-v2` → registry `folder-stack`
- 2026-12-01 · lição · "refinar/melhorar a animação" se repete em 3 peças (canhoto, detent, pastas-v2), e "precisa de movimento" no leque: peça nova já nasce com o movimento de abrir/fechar respondendo ao gesto, transições com mola e sombra contida, não estática nem com animação de enfeite.
- 2026-12-11 · kept · `2026-12-10-bilhete` · tá meio bugado ainda, faltou interatividade com mouse, etc · via /lab
- 2026-12-11 · kept · `2026-12-10-toggle-v2` · já não tem? · via /lab
- 2026-12-11 · kept · `2026-12-09-detent-v2` · surpreendente · via /lab
- 2026-12-11 · kept · `2026-12-09-tinta` · já vi · mais fluido · via /lab
- 2026-12-11 · kept · `2026-12-03-indice` · útil, óbvio · via /lab
- 2026-12-11 · kept · `2026-12-03-louver-v2` · sem propósito · via /lab
- 2026-12-11 · kept · `2026-12-04-corpo` · sem propósito · via /lab
- 2026-12-11 · kept · `2026-12-02-tipo` · pode tirar os labels de cima, deixa mais minimal, sem ser mudar type mas outra coisa mais minimal, um icon ou algo assim · via /lab
- 2026-12-11 · discarded · `2026-12-01-foco` · mt simples · via /lab
- 2026-12-11 · kept · `2026-12-10-vidro` · dahora ein · via /lab
- 2026-12-11 · kept · `2026-12-04-gaveteiro` · mostrar os cards dentro, clickáveis · via /lab
- 2026-12-11 · kept · `2026-12-04-canhoto-v2` · ta bugada a animacao, e tira essa listra com cor na esquerda · via /lab
- 2026-12-11 · discarded · `2026-12-03-icone` · bugado · via /lab
- 2026-12-11 · discarded · `2026-12-02-teclas-modo-v2` · bugado animacao · via /lab
- 2026-12-11 · kept · `2026-12-02-fio` · dahora mas sem proposito, pode tirar essa quantidade de label de cima · via /lab
- 2026-12-11 · discarded · `2026-12-01-passos` · ta bugado · via /lab
- 2026-12-11 · discarded · `2026-12-01-fuso-v2` · já vi · via /lab
- 2026-12-11 · kept · `2026-12-09-tom` · poderia ter diferentes formas, ou fazer um batom mesmo pra escolher o tom, mas deixa os tom com color bullet · via /lab
- 2026-12-12 · promoted · `2026-12-02-tipo` → registry `type-blocks`
- 2026-12-12 · promoted · `2026-12-03-indice` → registry `note-index`
- 2026-12-12 · promoted · `2026-12-03-louver-v2` → registry `visibility-blind`
- 2026-12-12 · promoted · `2026-12-04-corpo` → registry `type-gauge`
- 2026-12-12 · promoted · `2026-12-09-detent-v2` → registry `detent-speed`
- 2026-12-12 · promoted · `2026-12-09-tinta` → registry `ink-recurrence`
- 2026-12-12 · promoted · `2026-12-10-bilhete` → registry `ticket-roll`
- 2026-12-12 · promoted · `2026-12-10-toggle-v2` → registry `soft-lever`
- 2026-12-12 · promoted · `2026-12-02-fio` → registry `alert-wire`
- 2026-12-12 · promoted · `2026-12-04-canhoto-v2` → registry `tear-ticket`
- 2026-12-12 · promoted · `2026-12-04-gaveteiro` → registry `drawer-filter`
- 2026-12-12 · promoted · `2026-12-09-tom` → registry `shade-index`
- 2026-12-12 · promoted · `2026-12-10-vidro` → registry `privacy-glass`
- 2026-12-12 · lição · "bugado" apareceu em passos, icone, teclas-modo-v2, bilhete e canhoto-v2: fotografar a peça no MEIO do gesto e soltando no meio, com mouse e com toque, antes de publicar; o visual parado não mostra o defeito.
- 2026-12-12 · lição · peça de scroll também precisa aceitar o mouse arrastando e o clique (bilhete: "faltou interatividade com mouse"), não só a roda.
- 2026-12-12 · lição · tirar os rótulos de cima (tipo, fio): título curto no máximo, o resto quem diz é o objeto.
- 2026-12-12 · lição · conferir a peça no cartão REAL de /lab: interação é quadrada e sobram uns 235px de altura útil no celular e no tablet; a bancada sozinha não mostra o corte.
