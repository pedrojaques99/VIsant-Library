/*
 * CORPO: the reading size, chosen with a printer's type gauge. A cream card
 * prints "Aa" in five bodies; a clear acetate rider with a red hairline rides
 * the card, jumps from body to body under your pointer and leans with the speed
 * of the move. The text above is already set in the body under the hairline;
 * let go and that body stays.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useIdle } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-04-corpo",
  date: "2026-12-04",
  title: "Corpo",
  label: "CORPO",
  hint: "move along the gauge · click to set the size",
  hintTouch: "arraste pela régua e solte num tamanho",
  formula: "i = ⌊x / (w/5)⌋ · rider = i·w/5 (k 520 c 34) · lean = clamp(v / 300, ±5°) · corpo ∈ {12, 14, 16, 18, 22}",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "medium", response: "snap" },
  rationale: "aposta: typography 4/5, snap 11/17 · exploração: pointer 6/8, medium 7/15 · dia par: objeto físico, um tipômetro de acetato sobre papel em vez de um seletor de tamanho",
  catalogo: {
    nome: "type-gauge",
    titulo: "Tipômetro",
    descricao: "Tamanho do texto escolhido num tipômetro de papel: o cursor de acetato salta de corpo em corpo e o parágrafo acima já aparece no tamanho.",
    tags: ["tamanho", "fonte", "leitura", "acessibilidade", "preferências", "tipografia"],
    familia: "controles",
    quando: "Preferência de tamanho de leitura num app de texto, leitor ou configurações de acessibilidade, com poucos tamanhos fixos.",
    evite: "Ajuste livre em pixels ou zoom de página inteira (use um slider ou o zoom do navegador).",
  },
};

const SIZES = [12, 14, 16, 18, 22];
const N = SIZES.length;
const COPY = "Texto bom de ler deixa o olho descansar. Escolha o corpo que fica confortável pra você no dia a dia.";
const ink = (p: number) => `color-mix(in oklab, var(--ink) ${p}%, transparent)`;
const PAPER = "linear-gradient(176deg, color-mix(in oklab, var(--paper) 100%, white), color-mix(in oklab, var(--paper) 92%, black))";
const SHEET = "inset 0 1px 0 color-mix(in oklab, white 80%, transparent), 0 1px 2px color-mix(in oklab, black 18%, transparent), 0 14px 28px -14px color-mix(in oklab, black 45%, transparent)";
const ACETATE = "linear-gradient(100deg, color-mix(in oklab, white 34%, transparent), color-mix(in oklab, white 10%, transparent) 46%, color-mix(in oklab, white 22%, transparent))";
const LIFT = "inset 0 0 0 1px color-mix(in oklab, white 70%, transparent), inset 0 1px 0 white, 0 10px 18px -10px color-mix(in oklab, black 50%, transparent), 0 2px 3px -1px color-mix(in oklab, black 22%, transparent)";

export default function Experiment({ core = false }: { /** Só o núcleo: a régua com o cursor, sem o parágrafo nem o tamanho escrito. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(2);
  const [over, setOver] = React.useState(2);
  const down = React.useRef(false);
  const poke = useIdle(ref, () => setOver((o) => (o + 1) % N), 2400);
  const pos = useSpring(2, { stiffness: 520, damping: 34 });
  const vel = useVelocity(pos);
  const x = useTransform(pos, (p) => `${p * 100}%`);
  const lean = useTransform(vel, (v) => Math.max(-5, Math.min(5, v * 0.8)));

  React.useEffect(() => (reduce ? pos.jump(over) : pos.set(over)), [over, reduce, pos]);

  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) / r.width) * N)));
  };
  const pick = (i: number) => {
    poke();
    setOver(i);
    if (i !== picked) navigator.vibrate?.(5);
    setPicked(i);
  };

  return (
    <div className={`flex h-full w-full flex-col justify-center [--paper:color-mix(in_oklab,var(--chart-5)_9%,white)] [--ink:color-mix(in_oklab,var(--chart-3)_22%,black)] dark:[--paper:color-mix(in_oklab,var(--chart-3)_12%,white)] dark:[--ink:color-mix(in_oklab,var(--chart-1)_18%,black)] ${core ? "px-2" : "gap-6 rounded-tile bg-casa-tile p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="corpo-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={7} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.5 -0.1" />
        </filter>
      </svg>
      {!core && (
        <div className="flex flex-col gap-3">
          <div className="relative h-[132px] overflow-hidden [mask-image:linear-gradient(180deg,black_70%,transparent)]">
            {SIZES.map((s, k) => (
              <p key={s} aria-hidden={k !== over} className="absolute inset-x-0 top-0 m-0 leading-[1.5] text-casa-fg transition-opacity duration-[var(--dur-fast)]" style={{ fontSize: s, opacity: k === over ? 1 : 0 }}>
                {COPY}
              </p>
            ))}
          </div>
          <span aria-live="polite" className="font-casa-mono text-[12px] tabular-nums text-casa-fg-2">{SIZES[picked]} px</span>
        </div>
      )}
      <div
        ref={ref}
        role="radiogroup"
        aria-label="Tamanho do texto"
        data-lab-target=""
        className="relative w-full cursor-pointer touch-none select-none py-2"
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
        {/* the gauge: a printed card lying on the desk */}
        <div className="relative flex h-[118px] overflow-hidden rounded-[10px]" style={{ background: PAPER, boxShadow: SHEET }}>
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-40 mix-blend-multiply"><rect width="100%" height="100%" filter="url(#corpo-grain)" /></svg>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-3 [background:repeating-linear-gradient(90deg,var(--ink)_0_1px,transparent_1px_6px)] opacity-30" />
          {SIZES.map((s, k) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={picked === k}
              aria-label={`${s} pixels`}
              tabIndex={picked === k ? 0 : -1}
              onKeyDown={(e) => {
                const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const i = (k + d + N) % N;
                pick(i);
                (e.currentTarget.parentElement?.querySelectorAll("button")[i] as HTMLElement | undefined)?.focus();
              }}
              onClick={(e) => e.detail === 0 && pick(k)}
              className="relative flex min-w-0 flex-1 flex-col items-center justify-end gap-2 pb-5 outline-none focus-visible:[box-shadow:inset_var(--focus)]"
            >
              <span className="font-casa leading-none tracking-[-0.02em] transition-colors duration-[var(--dur-fast)]" style={{ fontSize: s * 1.6, color: ink(k === over ? 100 : 46) }}>Aa</span>
              <span className="font-casa-mono text-[12px] tabular-nums leading-none" style={{ color: ink(k === over ? 90 : 55) }}>{s}</span>
            </button>
          ))}
        </div>
        {/* the acetate rider: clear film, bright edge, red hairline */}
        <motion.div aria-hidden style={{ x, rotate: lean }} className="pointer-events-none absolute bottom-0 left-0 top-0 w-1/5 px-1">
          <div className="relative h-full rounded-[8px]" style={{ background: ACETATE, boxShadow: LIFT }}>
            <span className="absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-[color-mix(in_oklab,var(--destructive)_85%,transparent)]" />
            <span className="absolute left-1/2 top-1 size-1.5 -translate-x-1/2 rounded-full bg-[var(--destructive)]" />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
