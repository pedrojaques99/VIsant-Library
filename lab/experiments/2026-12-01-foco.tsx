/*
 * FOCO: a pricing table read under a single band of light. The band snaps to the
 * plan under your pointer and the other two fall back to quiet type, so comparing
 * three plans is reading one at a time; let go and that plan is the one you take.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useIdle } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-01-foco",
  date: "2026-12-01",
  title: "Foco",
  label: "FOCO",
  hint: "move across the plans · click one to pick it",
  hintTouch: "arraste pelos planos e solte num",
  formula: "i = ⌊x / (w/3)⌋ · band.x = i · w/3 (k 420 c 34) · opacityⱼ = 1 − 0.62·min(1, |j − i|)",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "light", intensity: "subtle", response: "snap" },
  rationale: "aposta: subtle 14/22, snap 11/17 · exploração: pointer 6/8, light 3/4 · dia ímpar: interface plana, a luz é uma faixa de foco que salta pra coluna do plano, sem objeto físico",
  catalogo: {
    nome: "plan-focus",
    titulo: "Foco de planos",
    descricao: "Tabela de preços em que uma faixa de luz salta pro plano sob o dedo e apaga os outros dois, pra comparar lendo um plano por vez.",
    tags: ["preço", "planos", "assinatura", "comparar", "pricing", "foco"],
    familia: "controles",
    quando: "Página de preços ou upgrade com dois a quatro planos, quando a pessoa precisa comparar e escolher um.",
    evite: "Tabelas com muitas linhas de recurso (use uma tabela comparativa completa) ou mais de quatro planos.",
  },
};

const PLANS = [
  { name: "Solo", price: "0", rows: ["3 projetos", "1 pessoa", "2 GB"] },
  { name: "Time", price: "49", rows: ["20 projetos", "5 pessoas", "50 GB"] },
  { name: "Estúdio", price: "129", rows: ["Sem limite", "25 pessoas", "1 TB"] },
];
const N = PLANS.length;
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, var(${c}) ${p}%, ${to})`;
const BAND = `linear-gradient(180deg, ${mix("--chart-1", 26)}, ${mix("--chart-1", 9)} 46%, transparent 92%)`;

function Column({ k, f, plan, picked, core }: { k: number; f: MotionValue<number>; plan: (typeof PLANS)[number]; picked: boolean; core: boolean }) {
  const opacity = useTransform(f, (v) => 1 - 0.62 * Math.min(1, Math.abs(v - k)));
  const scale = useTransform(f, (v) => 1 + 0.08 * Math.max(0, 1 - Math.abs(v - k)));
  return (
    <motion.div style={{ opacity }} className="relative flex flex-col items-center px-1 text-center">
      {!core && <span className="font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">{plan.name}</span>}
      <motion.span style={{ scale }} className={`${core ? "text-[46px]" : "mt-3 text-[clamp(36px,10vw,48px)]"} origin-bottom font-medium leading-none tracking-[-0.04em] text-casa-fg [font-variant-numeric:tabular-nums]`}>
        {plan.price}
      </motion.span>
      {!core && (
        <>
          <span className="mt-1.5 text-[12px] text-casa-fg-2">R$ / mês</span>
          <ul className="mt-5 flex flex-col gap-2.5 text-[13px] leading-tight text-casa-fg">
            {plan.rows.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </>
      )}
      <span aria-hidden className={`mt-4 size-1.5 rounded-full bg-[var(--chart-1)] transition-opacity duration-[var(--dur-base)] ${picked ? "opacity-100" : "opacity-0"}`} />
    </motion.div>
  );
}

export default function Experiment({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(1);
  const [focus, setFocus] = React.useState(1);
  const f = useSpring(1, { stiffness: 420, damping: 34 });
  const bandX = useTransform(f, (v) => `${v * 100}%`);
  const down = React.useRef(false);

  const aim = React.useCallback((i: number) => (setFocus(i), reduce ? f.jump(i) : f.set(i)), [f, reduce]);
  const poke = useIdle(ref, () => aim((focus + 1) % N), 2200);
  const at = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) / r.width) * N)));
  };
  const pick = (i: number) => {
    poke();
    aim(i);
    if (i !== picked) navigator.vibrate?.(6);
    setPicked(i);
  };

  return (
    <div className={`flex h-full w-full flex-col justify-center ${core ? "px-3" : "rounded-tile bg-casa-tile p-4"}`}>
      <div
        ref={ref}
        role="radiogroup"
        aria-label="Plano"
        data-lab-target=""
        className={`relative grid w-full cursor-pointer touch-none select-none grid-cols-3 ${core ? "h-full items-center" : "py-5"}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          down.current = true;
          poke();
          aim(at(e));
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && !down.current) return;
          poke();
          const i = at(e);
          if (i !== focus) aim(i);
        }}
        onPointerUp={(e) => ((down.current = false), pick(at(e)))}
        onPointerCancel={() => ((down.current = false), aim(picked))}
      >
        {/* the light: one band, a third wide, that only ever lands on a whole plan */}
        <motion.div aria-hidden style={{ x: bandX, background: BAND }} className="pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-[14px]">
          <span className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-[var(--chart-1)]" />
        </motion.div>
        {PLANS.map((p, k) => (
          <button
            key={p.name}
            type="button"
            role="radio"
            aria-checked={picked === k}
            aria-label={`${p.name}, ${p.price} reais por mês, ${p.rows.join(", ")}`}
            tabIndex={picked === k ? 0 : -1}
            onFocus={() => aim(k)}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const i = (k + d + N) % N;
              pick(i);
              (e.currentTarget.parentElement?.children[i + 1] as HTMLElement | undefined)?.focus();
            }}
            onClick={(e) => e.detail === 0 && pick(k)}
            className="relative rounded-[14px] outline-none focus-visible:[box-shadow:var(--focus)]"
          >
            <Column k={k} f={f} plan={p} picked={picked === k} core={core} />
          </button>
        ))}
      </div>
      {!core && (
        <div className="mt-2 flex items-center justify-between gap-3 border-t border-casa-line pt-3">
          <span aria-live="polite" className="text-[13px] text-casa-fg-2">
            {PLANS[picked].name} · R$ {PLANS[picked].price}/mês
          </span>
          <button type="button" className="h-11 rounded-control bg-casa-cta px-4 text-[13px] font-medium text-casa-cta-fg outline-none transition-transform duration-[var(--dur-press)] focus-visible:[box-shadow:var(--focus)] active:scale-[0.97]"
          >Continuar</button>
        </div>
      )}
    </div>
  );
}
