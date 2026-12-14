/*
 * LEADING: the reading density of an article, set the way a printer sets it:
 * three lines cast in brass, with copper leads slid between them. Point higher
 * or lower over the stack and the leads swap for thicker or thinner ones, the
 * lines part or close on a snap, and letting go keeps that spacing.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import type { LabMeta } from "../types";
import { useIdle } from "../hooks";

export const meta: LabMeta = {
  id: "2026-12-14-entrelinha",
  date: "2026-12-14",
  title: "Entrelinha",
  label: "LEADING",
  hint: "point up or down to set the leading",
  hintTouch: "arraste pra cima ou pra baixo",
  formula: "i = ⌊y / H · 4⌋ · g = [2, 8, 16, 26]_i · yₖ = (k − 1)(42 + spring(g, k 520 c 30)) · lead = g / 26",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "aposta: typography 8/11, subtle 23/36, snap 21/30 · exploração: pointer 9/12 · dia par: objeto físico, linhas de tipo fundido em latão com entrelinhas de cobre",
  catalogo: {
    nome: "leading-slugs",
    titulo: "Entrelinha de leitura",
    descricao: "Escolher a densidade de leitura de um texto apontando sobre três linhas fundidas em latão: as entrelinhas de cobre engrossam ou afinam e as linhas se afastam ou se juntam no encaixe.",
    tags: ["leitura", "entrelinha", "densidade", "tipografia", "preferências", "acessibilidade"],
    familia: "controles",
    quando: "Preferências de leitura de um artigo, e-book, documentação ou editor, com três a cinco densidades.",
    evite: "Ajuste fino com valor numérico livre (um campo de número basta) ou telas sem texto corrido.",
  },
};

const STEPS = [
  { gap: 2, name: "Compacta", lh: "1,1" },
  { gap: 8, name: "Padrão", lh: "1,3" },
  { gap: 16, name: "Arejada", lh: "1,5" },
  { gap: 26, name: "Ampla", lh: "1,8" },
];
const N = STEPS.length;
const SLUG = 42;
const LINES = ["A leitura respira", "quando cada linha", "tem onde pousar."];
const brass = (p: number, to: string) => `color-mix(in oklab, var(--brass) ${p}%, ${to})`;
const FACE = `linear-gradient(180deg, ${brass(70, "white")}, ${brass(92, "white")} 38%, ${brass(88, "black")} 100%)`;
const EDGE = `inset 0 1px 0 ${brass(40, "white")}, inset 0 -2px 0 ${brass(55, "black")}, 0 1px 0 ${brass(30, "black")}, 0 8px 12px -8px color-mix(in oklab, black 55%, transparent)`;

function Slug({ k, gap, text }: { k: number; gap: MotionValue<number>; text: string }) {
  const y = useTransform(gap, (g) => (k - 1) * (SLUG + g) - SLUG / 2);
  return (
    <motion.div style={{ y, background: FACE, boxShadow: EDGE }} className="absolute inset-x-0 top-1/2 flex h-[42px] items-center overflow-hidden rounded-[4px] px-4">
      <svg aria-hidden className="absolute inset-0 size-full opacity-30 mix-blend-multiply">
        <rect width="100%" height="100%" filter="url(#entrelinha-grain)" />
      </svg>
      <span className="relative whitespace-nowrap text-[clamp(18px,5.6vw,22px)] font-medium leading-none tracking-[-0.02em]" style={{ color: brass(26, "black"), textShadow: `0 1px 0 ${brass(55, "white")}` }}>
        {text}
      </span>
    </motion.div>
  );
}

function Lead({ k, gap }: { k: number; gap: MotionValue<number> }) {
  const y = useTransform(gap, (g) => (k - 1.5) * (SLUG + g) - 13);
  const scaleY = useTransform(gap, (g) => Math.max(0, g - 1) / 26);
  return (
    <motion.span
      aria-hidden
      style={{ y, scaleY }}
      className="absolute inset-x-5 top-1/2 h-[26px] rounded-[2px] [background:linear-gradient(180deg,color-mix(in_oklab,var(--cobre)_80%,white),var(--cobre)_40%,color-mix(in_oklab,var(--cobre)_70%,black))] [box-shadow:inset_0_1px_0_color-mix(in_oklab,var(--cobre)_60%,white)]"
    />
  );
}

export default function Entrelinha({ core = false }: { /** Só o núcleo: as três linhas de latão e as entrelinhas, sem o nome da densidade. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(3);
  const [over, setOver] = React.useState(3);
  const down = React.useRef(false);
  const gap = useSpring(STEPS[3].gap, { stiffness: 520, damping: 30 });
  const poke = useIdle(ref, () => setOver((o) => (o + 1) % N), 2400);

  React.useEffect(() => {
    if (reduce) gap.jump(STEPS[over].gap);
    else gap.set(STEPS[over].gap);
  }, [over, reduce, gap]);

  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(N - 1, Math.floor(((e.clientY - r.top) / r.height) * N)));
  };
  const show = (i: number) => {
    poke();
    if (i !== over) navigator.vibrate?.(5);
    setOver(i);
  };
  const pick = (i: number) => {
    show(i);
    setPicked(i);
  };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-5 [--brass:color-mix(in_oklab,var(--chart-4)_45%,color-mix(in_oklab,var(--chart-5)_70%,var(--muted-foreground)))] [--cobre:color-mix(in_oklab,var(--chart-1)_62%,var(--muted-foreground))] dark:[--brass:color-mix(in_oklab,var(--chart-3)_74%,var(--muted-foreground))] dark:[--cobre:color-mix(in_oklab,var(--chart-3)_52%,black)] ${core ? "" : "rounded-[var(--r-surface)] bg-card p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="entrelinha-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 1.1" numOctaves={2} seed={7} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.7 0 0 0 -0.2" />
        </filter>
      </svg>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Entrelinha"
        aria-valuemin={0}
        aria-valuemax={N - 1}
        aria-valuenow={picked}
        aria-valuetext={`${STEPS[picked].name}, ${STEPS[picked].lh}`}
        data-lab-target=""
        className="relative h-[190px] w-full max-w-[300px] cursor-ns-resize touch-none select-none rounded-[6px] outline-none focus-visible:[box-shadow:var(--focus)]"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          show(at(e));
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && !down.current) return;
          show(at(e));
        }}
        onPointerUp={(e) => ((down.current = false), pick(at(e)))}
        onPointerCancel={() => ((down.current = false), show(picked))}
        onKeyDown={(e) => {
          const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          pick(Math.max(0, Math.min(N - 1, picked + d)));
        }}
      >
        {[1, 2].map((k) => <Lead key={k} k={k} gap={gap} />)}
        {LINES.map((t, k) => <Slug key={k} k={k} gap={gap} text={t} />)}
      </div>
      {!core && (
        <span aria-live="polite" className="text-[13px] text-muted-foreground">
          {STEPS[over].name} · {STEPS[over].lh}
        </span>
      )}
    </div>
  );
}
