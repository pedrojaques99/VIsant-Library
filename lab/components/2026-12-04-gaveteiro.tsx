/*
 * GAVETEIRO: filter a catalog by pulling a drawer. Each drawer of a walnut
 * cabinet carries its category on a brass label plate, name set large with the
 * count in brackets beside it. Pull one down and it comes forward out of the
 * cabinet, its inside showing above the face: that category is the filter.
 * Pulling another closes the first; pushing the open one back shows everything.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-12-04-gaveteiro",
  date: "2026-12-04",
  title: "Gaveteiro",
  label: "GAVETA",
  hint: "pull a drawer down to filter",
  hintTouch: "puxe uma gaveta pra baixo",
  formula: "p = clamp(|Δ| / 40, 0, 1.15) · open if p > .4 (k 380 c 30) · face y = 24p, scale 1 + .05p",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "mechanical", intensity: "medium", response: "spring" },
  rationale: "componente do dia a partir de Ikon Living Website (behance/ui-ux): as categorias são a navegação, escritas grandes com a contagem entre colchetes. dia par: objeto físico, um gaveteiro de nogueira com plaquetas de latão. drag porque a interação de hoje é pointer e o componente de ontem foi press.",
  kind: "component",
  inspiration: "A navegação de uma loja de móveis feita só de tipografia: cada categoria escrita grande, com a quantidade de peças em colchetes ao lado, e é ler o nome que leva até as peças.",
  sketches: [
    "Uma argola de amostras de tecido pra escolher o estofado: perdeu porque o Leque (swatch-fan) já é um feixe de amostras.",
    "Uma parede de categorias correndo em letreiro que inclina com o celular: perdeu porque é tipografia solta sem objeto num dia par e o letreiro só enfeita.",
  ],
  source: {
    title: "Ikon Living Website",
    url: "https://www.behance.net/gallery/235797563/Ikon-Living-Website",
    studio: "Loonatiks Design Crew",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-04-ikon-living-website-loonatiks-design-cre/ref-1.jpg",
      "lab/.refs/2026-12-04-ikon-living-website-loonatiks-design-cre/ref-2.gif",
      "lab/.refs/2026-12-04-ikon-living-website-loonatiks-design-cre/ref-3.jpg",
    ],
  },
  catalogo: {
    nome: "drawer-filter",
    titulo: "Gaveteiro de categorias",
    descricao: "Filtro de categoria em forma de gaveteiro: puxar uma gaveta filtra por ela, com a quantidade de itens na plaqueta.",
    tags: ["filtro", "categoria", "catálogo", "loja", "gaveta", "contagem"],
    familia: "controles",
    quando: "Loja ou catálogo com 3 a 5 categorias grandes, quando a escolha de categoria é o primeiro gesto da página.",
    evite: "Filtros combinados ou muitas categorias (use chips ou uma lista com busca).",
  },
};

const CATS = [
  { name: "Salas", n: 12 },
  { name: "Quartos", n: 9 },
  { name: "Iluminação", n: 7 },
  { name: "Objetos", n: 13 },
];
const TOTAL = CATS.reduce((a, c) => a + c.n, 0);
const OPEN = 1;
const THRESH = 0.4;
const SPRING = { type: "spring", stiffness: 380, damping: 30 } as const;
const w = (p: number, to: string) => `color-mix(in oklab, var(--walnut) ${p}%, ${to})`;
const b = (p: number, to: string) => `color-mix(in oklab, var(--brass) ${p}%, ${to})`;
const FACE = `linear-gradient(180deg, ${w(78, "white")}, ${w(100, "white")} 18%, ${w(88, "black")})`;
const FACE_EDGE = `inset 0 1px 0 ${w(55, "white")}, inset 0 -2px 0 ${w(55, "black")}, inset 1px 0 0 ${w(70, "white")}, inset -1px 0 0 ${w(60, "black")}`;
const FRAME = `linear-gradient(180deg, ${b(70, "white")}, ${b(100, "white")} 45%, ${b(70, "black")})`;
const CARD = "linear-gradient(180deg, var(--paper), color-mix(in oklab, var(--paper) 90%, black))";
const KNOB = `radial-gradient(circle at 35% 30%, ${b(30, "white")}, ${b(100, "white")} 38%, ${b(55, "black")} 78%)`;

function Drawer({ k, p }: { k: number; p: MotionValue<number> }) {
  const y = useTransform(p, (v) => v * 24);
  const scale = useTransform(p, (v) => 1 + v * 0.05);
  const zIndex = useTransform(p, (v) => (v > 0.02 ? 2 : 1));
  const shadow = useTransform(p, (v) => `0 ${2 + v * 16}px ${4 + v * 22}px -${4 + v * 6}px color-mix(in oklab, black ${35 + v * 25}%, transparent)`);
  const c = CATS[k];
  return (
    <div className="relative h-[60px]">
      {/* the inside of the drawer, seen from above once the face comes forward */}
      <div aria-hidden className="absolute inset-x-1.5 top-0 h-7 rounded-[3px]" style={{ background: `linear-gradient(180deg, ${w(30, "black")}, ${w(52, "black")})`, boxShadow: `inset 0 3px 6px ${w(15, "black")}` }}>
        <div className="flex h-full items-end gap-1 px-2 pb-1">
          {Array.from({ length: Math.min(c.n, 9) }, (_, i) => (
            <span key={i} className="h-3.5 flex-1 rounded-[2px]" style={{ background: `color-mix(in oklab, var(--paper) ${70 + (i % 3) * 10}%, ${w(40, "black")})` }} />
          ))}
        </div>
      </div>
      <motion.div style={{ y, scale, boxShadow: shadow, background: FACE, zIndex }} className="absolute inset-0 flex items-center justify-between gap-3 rounded-[5px] px-3">
        <span aria-hidden className="absolute inset-0 rounded-[5px]" style={{ boxShadow: FACE_EDGE }} />
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full rounded-[5px] opacity-30 mix-blend-multiply"><rect width="100%" height="100%" filter="url(#gaveta-grain)" /></svg>
        {/* a cream card slid into a thin brass holder, like an apothecary drawer */}
        <span className="relative rounded-[4px] p-[2px]" style={{ background: FRAME, boxShadow: `0 1px 1px ${w(30, "black")}` }}>
          <span className="flex min-w-0 items-start gap-1 rounded-[2px] px-2.5 py-1.5" style={{ background: CARD, boxShadow: `inset 0 1px 2px ${w(30, "black")}` }}>
            <span className="truncate text-[17px] font-medium leading-none tracking-[-0.02em]" style={{ color: w(22, "black") }}>{c.name}</span>
            <span className="-mt-0.5 font-casa-mono text-[12px] leading-none tabular-nums" style={{ color: w(55, "black") }}>[{String(c.n).padStart(2, "0")}]</span>
          </span>
        </span>
        <span aria-hidden className="relative size-4 shrink-0 rounded-full" style={{ background: KNOB, boxShadow: `0 2px 3px ${w(25, "black")}, inset 0 -1px 1px ${b(50, "black")}` }} />
      </motion.div>
    </div>
  );
}

export default function Gaveteiro({ core = false }: { /** Só o núcleo: o gaveteiro, sem a linha que diz o que está filtrado. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const pulls = [useMotionValue(0), useMotionValue(0), useMotionValue(0), useMotionValue(0)];
  const [open, setOpen] = React.useState<number | null>(null);
  const drag = React.useRef<{ k: number; x: number; y: number; base: number; moved: boolean } | null>(null);

  const settle = (k: number, to: number) => (reduce ? pulls[k].jump(to) : animate(pulls[k], to, SPRING));
  const choose = (k: number | null) => {
    pulls.forEach((_, i) => settle(i, i === k ? OPEN : 0));
    if (k !== open) navigator.vibrate?.(8);
    setOpen(k);
  };
  const rowAt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(CATS.length - 1, Math.floor(((e.clientY - r.top) / r.height) * CATS.length)));
  };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center [--walnut:color-mix(in_oklab,var(--chart-1)_14%,oklch(0.4_0.045_60))] [--brass:color-mix(in_oklab,var(--chart-4)_30%,oklch(0.74_0.06_80))] [--paper:oklch(0.95_0.02_85)] dark:[--walnut:color-mix(in_oklab,var(--chart-3)_12%,oklch(0.37_0.045_58))] dark:[--brass:color-mix(in_oklab,var(--chart-3)_30%,oklch(0.74_0.06_80))] ${core ? "p-3" : "gap-5 rounded-tile bg-casa-tile p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="gaveta-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.6" numOctaves={3} seed={11} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.8 -0.25" />
        </filter>
      </svg>
      {/* the carcass: a darker frame the drawers sit in */}
      <div
        data-lab-target=""
        role="radiogroup"
        aria-label="Filtrar por categoria"
        className="relative flex w-full max-w-[320px] cursor-grab touch-none select-none flex-col gap-2 rounded-[9px] p-2 active:cursor-grabbing"
        style={{ background: `linear-gradient(180deg, ${w(62, "black")}, ${w(45, "black")})`, boxShadow: `inset 0 1px 0 ${w(70, "white")}, 0 18px 30px -18px color-mix(in oklab, black 60%, transparent), 0 2px 4px -1px color-mix(in oklab, black 30%, transparent)` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const k = rowAt(e);
          pulls[k].stop();
          drag.current = { k, x: e.clientX, y: e.clientY, base: pulls[k].get(), moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dy = e.clientY - d.y;
          const dist = Math.hypot(e.clientX - d.x, dy);
          if (dist > 4) d.moved = true;
          // a closed drawer comes out however the finger pulls; an open one goes back with an upward push
          const v = d.base < 0.5 ? dist / 40 : d.base + dy / 40;
          pulls[d.k].set(v > 1.15 ? 1.15 + (v - 1.15) * 0.2 : Math.max(0, v));
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          if (!d.moved) return choose(open === d.k ? null : d.k); // a tap toggles too
          const p = pulls[d.k].get();
          if (p > THRESH) choose(d.k);
          else if (open === d.k) choose(null);
          else settle(d.k, 0);
        }}
        onPointerCancel={() => {
          const d = drag.current;
          drag.current = null;
          if (d) settle(d.k, open === d.k ? OPEN : 0);
        }}
      >
        {CATS.map((c, k) => (
          <button
            key={c.name}
            type="button"
            role="radio"
            aria-checked={open === k}
            aria-label={`${c.name}, ${c.n} peças`}
            onClick={(e) => e.detail === 0 && choose(open === k ? null : k)}
            className="block w-full rounded-[5px] text-left outline-none focus-visible:[box-shadow:var(--focus)]"
          >
            <Drawer k={k} p={pulls[k]} />
          </button>
        ))}
      </div>
      {!core && (
        <p aria-live="polite" className="m-0 text-[14px] text-casa-fg-2">
          {open === null ? `Todas as ${TOTAL} peças` : `${CATS[open].n} peças em ${CATS[open].name}`}
        </p>
      )}
    </div>
  );
}
