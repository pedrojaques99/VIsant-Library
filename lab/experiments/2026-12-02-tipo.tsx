/*
 * TIPO: five wood type blocks in a composing tray, one per font weight. The block
 * under your pointer jumps up out of the line with its letter inked, and the
 * headline above is set in that weight; let go and the weight stays.
 */
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useIdle } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-02-tipo",
  date: "2026-12-02",
  title: "Tipo",
  label: "TIPO",
  hint: "move over the blocks · click to set the weight",
  hintTouch: "arraste pelos tipos e solte num",
  formula: "i = ⌊x / (w/5)⌋ · lift = −13 (k 520 c 24) · wght = 200 + 175·i",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "aposta: typography 4/5, subtle 14/22, snap 11/17 · exploração: pointer 6/8 · dia par: objeto físico, tipos de madeira em vez de um seletor de peso",
  catalogo: {
    nome: "type-blocks",
    titulo: "Tipos de madeira",
    descricao: "Seletor de peso da fonte feito de tipos de madeira: o bloco sob o dedo salta da fileira já entintado e o título muda de peso.",
    tags: ["tipografia", "peso", "fonte", "editor", "seletor", "madeira"],
    familia: "controles",
    quando: "Editor de marca, tema ou texto em que a pessoa escolhe o peso do título entre poucas opções e quer ver antes de soltar.",
    evite: "Ajuste fino de eixo variável (use um slider) ou listas com mais de seis pesos.",
  },
};

const WEIGHTS = [
  { w: 200, name: "Extraleve" },
  { w: 375, name: "Normal" },
  { w: 550, name: "Médio" },
  { w: 725, name: "Negrito" },
  { w: 900, name: "Preto" },
];
const N = WEIGHTS.length;
const wood = (p: number, to: string) => `color-mix(in oklab, var(--wood) ${p}%, ${to})`;
const SIDE = `linear-gradient(180deg, ${wood(50, "black")}, ${wood(30, "black")})`;
const FACE = `linear-gradient(168deg, ${wood(64, "white")}, ${wood(82, "white")} 45%, ${wood(86, "black")})`;
const EDGE = `inset 0 1.5px 0 ${wood(35, "white")}, inset 1px 0 0 ${wood(60, "white")}, inset -1px -2px 0 ${wood(62, "black")}`;
const GLYPH = "absolute inset-x-0 bottom-3 top-0 grid place-items-center text-[clamp(34px,11vw,48px)] leading-none";

function Block({ k, up }: { k: number; up: boolean }) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : ({ type: "spring", stiffness: 520, damping: 24 } as const);
  const weight = { fontWeight: WEIGHTS[k].w };
  return (
    <motion.span initial={false} animate={{ y: up ? -13 : 0, rotate: up ? -1.5 : 0 }} transition={t} className="relative block h-full w-full">
      {/* the body under the face: the depth of the block */}
      <span aria-hidden className="absolute inset-x-0 -bottom-2 top-3 rounded-[5px]" style={{ background: SIDE }} />
      <span aria-hidden className="absolute inset-x-0 bottom-3 top-0 overflow-hidden rounded-[5px]" style={{ background: FACE, boxShadow: EDGE }}>
        <svg className="absolute inset-0 size-full opacity-60 mix-blend-multiply">
          <rect width="100%" height="100%" filter="url(#tipo-grain)" />
        </svg>
      </span>
      <span aria-hidden className={GLYPH} style={{ ...weight, color: wood(40, "black"), textShadow: `0 1px 0 ${wood(45, "white")}` }}>a</span>
      <span aria-hidden className={`${GLYPH} transition-opacity duration-[var(--dur-fast)] ${up ? "opacity-100" : "opacity-0"}`} style={{ ...weight, color: wood(6, "black") }}>a</span>
    </motion.span>
  );
}

export default function Experiment({ core = false }: { /** Só o núcleo: os tipos na bandeja, sem o título nem o nome do peso. */ core?: boolean } = {}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(3);
  const [over, setOver] = React.useState(3);
  const down = React.useRef(false);
  const poke = useIdle(ref, () => setOver((o) => (o + 1) % N), 2200);
  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) / r.width) * N)));
  };
  const pick = (i: number) => {
    poke();
    setOver(i);
    if (i !== picked) navigator.vibrate?.(6);
    setPicked(i);
  };

  return (
    <div className={`flex h-full w-full flex-col justify-center [--wood:color-mix(in_oklab,var(--chart-5)_76%,var(--casa-fg-3))] dark:[--wood:color-mix(in_oklab,var(--chart-3)_76%,var(--casa-fg-3))] ${core ? "" : "gap-9 rounded-tile bg-casa-tile p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="tipo-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.42 0.012" numOctaves={3} seed={4} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 -0.28" />
        </filter>
      </svg>
      {!core && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-[clamp(30px,9vw,44px)] leading-[1.05] tracking-[-0.03em] text-casa-fg" style={{ fontWeight: WEIGHTS[over].w }}>
            Que bom te ver
          </p>
          <span aria-live="polite" className="text-[13px] text-casa-fg-2">{WEIGHTS[picked].name}, {WEIGHTS[picked].w}</span>
        </div>
      )}
      <div
        ref={ref}
        role="radiogroup"
        aria-label="Peso da fonte"
        data-lab-target=""
        className="relative flex w-full cursor-pointer touch-none select-none gap-1.5 pt-4"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          poke();
          setOver(at(e));
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && !down.current) return;
          poke();
          setOver(at(e));
        }}
        onPointerUp={(e) => ((down.current = false), pick(at(e)))}
        onPointerCancel={() => ((down.current = false), setOver(picked))}
      >
        {WEIGHTS.map((m, k) => (
          <button
            key={m.w}
            type="button"
            role="radio"
            aria-checked={picked === k}
            aria-label={`${m.name}, ${m.w}`}
            tabIndex={picked === k ? 0 : -1}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const i = (k + d + N) % N;
              pick(i);
              (e.currentTarget.parentElement?.children[i] as HTMLElement | undefined)?.focus();
            }}
            onClick={(e) => e.detail === 0 && pick(k)}
            className={`relative min-w-0 flex-1 cursor-pointer rounded-[6px] outline-none focus-visible:[box-shadow:var(--focus)] ${core ? "aspect-[1/2]" : "aspect-[5/8]"}`}
          >
            <Block k={k} up={over === k} />
          </button>
        ))}
        {/* the tray lip the blocks stand behind */}
        <span aria-hidden className="pointer-events-none absolute -bottom-2 -left-1 -right-1 h-3.5 rounded-[5px] [background:linear-gradient(180deg,color-mix(in_oklab,var(--wood)_30%,black),color-mix(in_oklab,var(--wood)_14%,black))] [box-shadow:inset_0_1px_0_color-mix(in_oklab,var(--wood)_60%,transparent)]" />
      </div>
    </div>
  );
}
