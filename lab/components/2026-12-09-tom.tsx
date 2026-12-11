/*
 * TOM: pick the shade of a product from a quiet index of names. Sweep the list
 * (mouse over it, finger along it) and a small dot rides beside the name you
 * are on while the stage beside it shows only that one shade, large, on its
 * own. Letting go keeps it. One object at a time: no grid of chips, no ring
 * around a swatch, the name is the control and the colour is the answer.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useIdle } from "../hooks";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-09-tom",
  date: "2026-12-09",
  title: "Tom",
  label: "TOM",
  hint: "sweep the names · click to keep the shade",
  hintTouch: "deslize o dedo nos nomes",
  formula: "i = floor((y − top) / h · N) · dot y = i · h (k 520 c 38) · stage: fill → shadeᵢ, s .94 → 1 (k 300 c 24)",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "componente do dia a partir de Bulle (behance/ui-ux): um índice quieto de nomes e um objeto por vez no palco. dia ímpar: interface plana, só tipografia, espaço e uma cor. aposta: pointer 6/8, typography 4/5, subtle 14/22, snap 11/17; pointer porque a interação de hoje é scroll e a revisão é inclinação.",
  inspiration: "Um catálogo que mostra um objeto por vez: o índice é só uma coluna de nomes em cinza com um ponto no atual, e todo o resto da tela fica pra aquele objeto sozinho.",
  sketches: [
    "Grade de amostras redondas com o nome embaixo e um anel no escolhido: perdeu porque é o seletor de cor de toda loja, sem ponto de vista, e o dono descarta o que parece biblioteca padrão.",
    "Faixa de miniaturas na lateral que rola pra trocar o objeto grande: perdeu porque repete o scroll da interação de hoje e precisaria de fotos.",
  ],
  source: {
    title: "Bulle — Lip & Cheek Objects",
    url: "https://www.behance.net/gallery/258646447/Bulle-Lip-Cheek-Objects2305",
    studio: "Eprume Design",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-09-bulle-lip-cheek-objects23-05-eprume-desi/ref-1.png",
      "lab/.refs/2026-12-09-bulle-lip-cheek-objects23-05-eprume-desi/ref-2.png",
      "lab/.refs/2026-12-09-bulle-lip-cheek-objects23-05-eprume-desi/ref-3.png",
    ],
  },
  catalogo: {
    nome: "shade-index",
    titulo: "Índice de tons",
    descricao: "Escolher a variante de um produto passando o dedo por uma coluna de nomes: um ponto acompanha o nome e o palco ao lado mostra só aquele tom, grande.",
    tags: ["variante", "cor", "tom", "produto", "loja", "seletor"],
    familia: "controles",
    quando: "Página de produto com quatro a oito variantes de cor ou acabamento, quando cada uma tem nome próprio.",
    evite: "Mais de oito variantes (use filtro), variantes sem nome ou escolha de cor livre (use um seletor de cor).",
  },
};

const m = (a: number, x: string, y: string) => `color-mix(in oklab, ${x} ${a}%, ${y})`;
const R = "var(--destructive)";
const SHADES = [
  { name: "Rosa seco", fill: m(42, R, "white") },
  { name: "Argila", fill: m(55, m(50, R, "var(--chart-5)"), "white") },
  { name: "Coral", fill: m(78, m(60, R, "var(--chart-5)"), "white") },
  { name: "Tijolo", fill: m(72, R, "black") },
  { name: "Cacau", fill: m(38, R, "black") },
  { name: "Vinho", fill: m(52, m(85, R, "var(--chart-4)"), "black") },
];
const N = SHADES.length;
const clamp = (v: number) => Math.max(0, Math.min(N - 1, v));

export default function Tom({ core = false }: { /** Só o núcleo: índice e palco, sem preço nem botão. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const list = React.useRef<HTMLDivElement>(null);
  const [kept, setKept] = React.useState(1);
  const [at, setAt] = React.useState(1);
  const down = React.useRef(false);
  const row = core ? 34 : 32; // px per name
  const f = useSpring(1, { stiffness: 520, damping: 38 });
  const dotY = useTransform(f, (v) => v * row);
  const breath = useSpring(1, { stiffness: 300, damping: 24 });

  const show = React.useCallback(
    (i: number) => {
      setAt(i);
      if (reduce) return f.jump(i);
      f.set(i);
      breath.jump(0.94);
      breath.set(1);
    },
    [f, breath, reduce],
  );
  const poke = useIdle(list, () => show((at + 1) % N), 2400);
  const idx = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(Math.floor(((e.clientY - r.top) / r.height) * N));
  };
  const keep = (i: number) => {
    if (i !== kept) navigator.vibrate?.(6);
    setKept(i);
    show(i);
  };
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" && !down.current) return;
    poke();
    const i = idx(e);
    if (i !== at) show(i);
  };

  return (
    <div className={`flex h-full w-full items-center ${core ? "justify-center gap-7 px-4" : "flex-col items-stretch gap-5 rounded-tile bg-casa-tile p-5"}`}>
      <div className={`flex items-center ${core ? "gap-7" : "justify-between gap-5"}`}>
        {/* the index: names only, a dot beside the one on stage */}
        <div
          ref={list}
          role="radiogroup"
          aria-label="Tom"
          data-lab-target=""
          className="relative cursor-pointer touch-none select-none py-1 pl-5"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            down.current = true;
            poke();
            show(idx(e));
          }}
          onPointerMove={move}
          onPointerUp={(e) => ((down.current = false), keep(idx(e)))}
          onPointerCancel={() => ((down.current = false), show(kept))}
        >
          <motion.span aria-hidden style={{ y: dotY, height: row }} className="absolute left-1 top-1 flex items-center">
            <span className="size-[7px] rounded-full bg-casa-fg" />
          </motion.span>
          {SHADES.map((s, i) => (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={kept === i}
              tabIndex={kept === i ? 0 : -1}
              style={{ height: row }}
              onFocus={() => show(i)}
              onClick={(e) => e.detail === 0 && keep(i)}
              onKeyDown={(e) => {
                const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const j = (i + d + N) % N;
                keep(j);
                (e.currentTarget.parentElement?.querySelectorAll("button")[j] as HTMLElement | undefined)?.focus();
              }}
              className={`flex w-full items-center whitespace-nowrap rounded-[6px] text-left tracking-[-0.01em] outline-none transition-colors duration-[var(--dur-base)] focus-visible:[box-shadow:var(--focus)] ${core ? "text-[17px]" : "text-[16px]"} ${i === at ? "text-casa-fg" : "text-casa-fg-3"}`}
            >
              {s.name}
            </button>
          ))}
        </div>
        {/* the stage: one shade, alone, large, cut like the tip of the product */}
        <motion.div
          aria-hidden
          style={{ scale: breath, backgroundColor: SHADES[at].fill }}
          className={`shrink-0 origin-bottom rounded-b-[44px] rounded-t-[10px] transition-[background-color] duration-[var(--dur-slow)] ease-[var(--ease-out)] [clip-path:polygon(0_26%,100%_0,100%_100%,0_100%)] ${core ? "h-[184px] w-[80px]" : "h-[clamp(150px,44vw,196px)] w-[clamp(66px,19vw,86px)]"}`}
        />
      </div>
      {!core && (
        <div className="flex items-end justify-between gap-4 border-t border-casa-line pt-4">
          <div className="flex flex-col gap-1">
            <span aria-live="polite" className="text-[22px] font-medium leading-none tracking-[-0.03em] text-casa-fg">{SHADES[kept].name}</span>
            <span className="text-[13px] text-casa-fg-2">Batom cremoso · R$ 89</span>
          </div>
          <button type="button" className="h-11 shrink-0 rounded-control bg-casa-cta px-4 text-[13px] font-medium text-casa-cta-fg outline-none transition-transform duration-[var(--dur-press)] focus-visible:[box-shadow:var(--focus)] active:scale-[0.97]">
            Adicionar
          </button>
        </div>
      )}
    </div>
  );
}
