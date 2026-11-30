/*
 * TRIAGEM: a steel inbox tray balanced on a knife edge. Tip it and the slip on top
 * slides down the slope into the archive or keep chute; level it and the next
 * message is waiting, so a whole inbox goes by with one wrist.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useTilt } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-11-30-triagem",
  date: "2026-11-30",
  title: "Triagem",
  label: "TRIAGEM",
  hint: "drag sideways or tilt to sort the slip",
  hintTouch: "incline ou arraste pro lado",
  formula: "θ = clamp(Δx/6 | γ/2, ±14°) · sort ⇐ |θ| > 9° · k 210 c 22",
  rules: [
    "one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state",
    "tactile-object", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion",
    "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-tilt", "mobile-perf",
  ],
  status: "candidate",
  tags: { input: "tilt", family: "mechanical", intensity: "subtle", response: "spring" },
  rationale: "aposta: tilt 2/2, mechanical 6/8, subtle 9/14, spring 5/8",
  catalogo: {
    nome: "triage-tray",
    titulo: "Bandeja de triagem",
    descricao: "Triagem de caixa de entrada numa bandeja basculante: incline ou arraste e a ficha de cima escorrega para arquivar ou manter.",
    tags: ["triagem", "inbox", "arquivar", "inclinar", "giroscópio", "fila"],
    familia: "controles",
    quando: "Decidir uma fila curta de itens com duas saídas, como arquivar ou manter, numa tela com espaço.",
    evite: "Filas longas ou itens que precisam de leitura antes de decidir.",
  },
};

const MAIL = [
  ["Financeiro", "Nota fiscal de outubro"],
  ["Eventos", "Convite pra quinta"],
  ["Marina", "Proposta revisada"],
  ["Boletim", "Resumo da semana"],
] as const;
const MAX = 14, SORT = 9, ARM = 4;
const mix = (c: string, p: number) => `color-mix(in srgb, var(${c}) ${p}%, transparent)`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const TRAY = `inset 0 1px 0 ${mix("--casa-fg", 22)}, 0 2px 4px ${mix("--casa-bg", 80)}, 0 20px 28px -14px ${mix("--casa-bg", 95)}`;
const WELL = `inset 0 4px 10px ${mix("--casa-bg", 95)}, inset 0 -1px 0 ${mix("--casa-fg", 12)}`;
const SLIP = `inset 0 1px 0 ${mix("--casa-fg", 25)}, 0 2px 3px ${mix("--casa-bg", 80)}, 0 10px 14px -6px ${mix("--casa-bg", 90)}`;

export default function Triagem() {
  const reduce = useReducedMotion();
  const raw = useMotionValue(0); // tray angle, degrees
  const sprung = useSpring(raw, { stiffness: 210, damping: 22 });
  const tip = reduce ? raw : sprung;
  const out = useMotionValue(0); // extra travel once the slip is let go
  const x = useTransform(() => out.get() + tip.get() * 2.4);
  const fade = useTransform(x, [-150, -90, 0, 90, 150], [0, 1, 1, 1, 0]);
  const shine = useTransform(tip, (t) => -t * 5);
  const [n, setN] = React.useState(0);
  const [tally, setTally] = React.useState([0, 0]); // archived, kept
  const armed = React.useRef(true);
  const busy = React.useRef(false); // a slip is still sliding
  const start = React.useRef<number | null>(null);

  const sort = (side: -1 | 1) => {
    if (!armed.current || busy.current) return;
    armed.current = false;
    busy.current = true;
    navigator.vibrate?.([5, 40, 12]);
    const land = () => {
      setN((v) => v + 1);
      setTally(([a, k]) => (side < 0 ? [a + 1, k] : [a, k + 1]));
      out.jump(0);
      busy.current = false;
    };
    if (reduce) land();
    else animate(out, side * 150, { type: "spring", stiffness: 260, damping: 30 }).then(land);
  };
  useMotionValueEvent(raw, "change", (t) => {
    if (Math.abs(t) < ARM) armed.current = true;
    else if (Math.abs(t) > SORT) sort(t < 0 ? -1 : 1);
  });
  const lean = (t: number) => (reduce ? raw.jump(t) : raw.set(t));
  const gyro = useTilt((g) => { if (start.current === null) lean(clamp(g * 0.5, -MAX, MAX)); });
  const release = () => { start.current = null; armed.current = true; lean(0); };
  const [from, subject] = MAIL[n % MAIL.length];

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label="Triagem: seta esquerda arquiva, seta direita mantém"
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        armed.current = true;
        sort(e.key === "ArrowLeft" ? -1 : 1);
      }}
      onPointerDown={(e) => {
        gyro.enable();
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = e.clientX;
      }}
      onPointerMove={(e) => { if (start.current !== null) lean(clamp((e.clientX - start.current) / 6, -MAX, MAX)); }}
      onPointerUp={release}
      onPointerCancel={release}
      className="relative isolate flex h-full w-full cursor-grab touch-none select-none flex-col items-center justify-center gap-4 overflow-hidden rounded-tile bg-casa-tile outline-none focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing"
    >
      <p aria-live="polite" className="sr-only">{`Na vez: ${from}, ${subject}. Arquivadas ${tally[0]}, mantidas ${tally[1]}.`}</p>
      <div aria-hidden className="flex flex-col items-center">
        {/* tray body → recessed bed → paper slip */}
        <motion.div style={{ rotate: tip, boxShadow: TRAY }} className="w-[248px] rounded-[18px] p-2 [background:linear-gradient(180deg,color-mix(in_srgb,var(--casa-fg)_16%,var(--casa-tile-2)),var(--casa-tile))]">
          <div style={{ boxShadow: WELL }} className="relative h-[96px] overflow-hidden rounded-[12px] bg-casa-bg">
            <div className="absolute inset-x-8 top-[19px] h-[62px] translate-y-[5px] scale-[0.94] rounded-[8px] bg-casa-tile" />
            <motion.div style={{ x, opacity: fade, boxShadow: SLIP }} className="absolute left-1/2 top-[15px] -ml-[82px] flex h-[62px] w-[164px] flex-col justify-center rounded-[8px] px-3 [background:linear-gradient(170deg,color-mix(in_srgb,var(--casa-fg)_14%,var(--casa-tile-2)),var(--casa-tile-2))]">
              <span className="font-casa-mono text-[9px] uppercase tracking-[0.14em] text-casa-fg-3">{from}</span>
              <span className="truncate text-[12px] font-medium text-casa-fg">{subject}</span>
            </motion.div>
            <motion.span style={{ x: shine }} className="pointer-events-none absolute inset-x-10 top-0 h-px [background:linear-gradient(90deg,transparent,var(--casa-fg-2),transparent)]" />
          </div>
        </motion.div>
        {/* knife-edge pivot */}
        <div className="mt-1 h-[16px] w-[34px] [background:linear-gradient(90deg,var(--casa-fg-3),var(--casa-fg-2)_45%,var(--casa-tile-2))] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
        <div style={{ boxShadow: SLIP }} className="h-[5px] w-[96px] rounded-full bg-casa-tile-2" />
      </div>
      <div aria-hidden className="flex w-[248px] justify-between font-casa-mono text-[10px] uppercase tracking-[0.14em] text-casa-fg-3">
        <span>← arquivar <b className="tabular-nums text-casa-fg">{tally[0]}</b></span>
        <span><b className="tabular-nums text-casa-fg">{tally[1]}</b> manter →</span>
      </div>
    </div>
  );
}
