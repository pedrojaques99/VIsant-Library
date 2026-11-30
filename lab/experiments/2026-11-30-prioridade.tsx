/*
 * PRIORIDADE: a glass vial whose dose is the task's priority. Run the pointer up
 * the glass and the liquid flows to the nearest mark, redder as it climbs, so
 * urgency reads from across the room without a single badge.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useIdle } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-11-30-prioridade",
  date: "2026-11-30",
  title: "Prioridade",
  label: "PRIORIDADE",
  hint: "move up the vial to set priority",
  hintTouch: "arraste no frasco pra cima ou pra baixo",
  formula: "i = round((1 − y/h)·3) · fill = .2 + .25i · slosh v = Δi·260 · k 120 c 14",
  rules: [
    "one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state",
    "tactile-object", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion",
    "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf",
  ],
  status: "candidate",
  tags: { input: "pointer", family: "fluid", intensity: "medium", response: "snap" },
  rationale: "aposta: snap 8/13 · exploração: pointer 3/5, fluid 1/1, medium 5/8 · dia par: objeto físico (frasco de vidro), cor só no líquido",
  catalogo: {
    nome: "priority-vial",
    titulo: "Frasco de prioridade",
    descricao: "Prioridade de tarefa como a dose de um frasco de vidro: o líquido sobe até a marca e fica mais vermelho quanto mais urgente.",
    tags: ["prioridade", "urgência", "tarefa", "nível", "líquido", "seletor"],
    familia: "controles",
    quando: "Definir a prioridade de uma tarefa ou chamado com quatro níveis, num detalhe ou num painel lateral.",
    evite: "Listas densas, onde a prioridade precisa caber numa linha.",
  },
};

const LEVELS = [
  { name: "Baixa", note: "pode esperar", heat: 40 },
  { name: "Média", note: "nesta semana", heat: 62 },
  { name: "Alta", note: "ainda hoje", heat: 82 },
  { name: "Urgente", note: "larga tudo", heat: 100 },
];
const H = 196; // inner height of the glass, px
const fill = (i: number) => 0.2 + 0.25 * i;
const top = (f: number) => 8 + (1 - f) * H;
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, var(${c}) ${p}%, ${to})`;
const liquor = (heat: number) => mix("--destructive", heat, "var(--casa-fg-3)");
const GLASS = `inset 6px 0 10px -6px ${mix("--casa-fg", 30)}, inset -4px 0 8px -5px ${mix("--casa-fg", 22)}, inset 0 -10px 18px -12px ${mix("--casa-fg", 28)}, 0 0 0 1px ${mix("--casa-fg", 14)}, 0 18px 30px -18px ${mix("--casa-bg", 90)}`;

export default function Prioridade() {
  const reduce = useReducedMotion();
  const vial = React.useRef<HTMLDivElement>(null);
  const [i, setI] = React.useState(1);
  const level = useMotionValue(fill(1));
  const flow = useSpring(level, { stiffness: 120, damping: 14 });
  const y = useTransform(reduce ? level : flow, top);
  const slosh = useMotionValue(0);
  const held = React.useRef(false);

  const pick = (n: number) => {
    const to = Math.max(0, Math.min(3, n));
    if (to === i) return;
    if (reduce) level.jump(fill(to));
    else {
      level.set(fill(to));
      animate(slosh, 0, { type: "spring", velocity: (to - i) * 260, stiffness: 180, damping: 7 });
    }
    navigator.vibrate?.(6);
    setI(to);
  };
  const poke = useIdle(vial, () => pick(i === 3 ? 1 : i + 1), 2400);
  const fromPointer = (clientY: number) => {
    const r = vial.current?.getBoundingClientRect();
    if (r) pick(Math.round((1 - (clientY - r.top) / r.height) * 3));
  };
  const now = LEVELS[i];

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Prioridade da tarefa"
      aria-valuemin={0}
      aria-valuemax={3}
      aria-valuenow={i}
      aria-valuetext={`${now.name}, ${now.note}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        held.current = true;
        poke();
        fromPointer(e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" && !held.current) return;
        poke();
        fromPointer(e.clientY);
      }}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
      onKeyDown={(e) => {
        const keys: Record<string, number> = { ArrowUp: i + 1, ArrowRight: i + 1, ArrowDown: i - 1, ArrowLeft: i - 1, Home: 0, End: 3 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        poke();
        pick(keys[e.key]);
      }}
      className="relative isolate flex h-full min-h-[300px] w-full cursor-ns-resize touch-none select-none items-center justify-center gap-8 overflow-hidden rounded-tile bg-casa-tile outline-none focus-visible:[box-shadow:var(--focus)]"
    >
      {/* the vial: tinted light on the table → contact shadow → glass → liquid → refraction */}
      <div className="relative h-[212px] w-[72px] shrink-0">
        <div style={{ background: liquor(now.heat), opacity: 0.16 + i * 0.08 }} className="absolute -bottom-5 left-1/2 h-8 w-[132px] -translate-x-1/2 rounded-[50%] blur-[14px] transition-[background-color,opacity] duration-[var(--dur-slow)]" />
        <div className="absolute -bottom-1.5 left-1/2 h-2.5 w-[64px] -translate-x-1/2 rounded-[50%] bg-casa-bg opacity-70 blur-[4px]" />
        <div ref={vial} style={{ boxShadow: GLASS }} className="absolute inset-0 overflow-hidden rounded-b-[36px] rounded-t-[12px] [background:linear-gradient(90deg,color-mix(in_srgb,var(--casa-fg)_9%,transparent),transparent_38%,transparent_70%,color-mix(in_srgb,var(--casa-fg)_6%,transparent))]">
          <motion.div style={{ y, rotate: slosh }} className="absolute -left-1/2 top-0 h-[260px] w-[200%] origin-top">
            <div
              style={{ background: `linear-gradient(180deg, ${mix("--casa-fg", 22, liquor(now.heat))} 0 3px, ${liquor(now.heat)} 5px, ${mix("--casa-bg", 30, liquor(now.heat))} 100%)` }}
              className="h-full w-full"
            />
            {/* meniscus: the surface catches the light */}
            <span style={{ background: mix("--casa-fg", 30, liquor(now.heat)) }} className="absolute left-1/4 top-[-4px] h-[9px] w-1/2 rounded-[50%]" />
            <span className="absolute left-[46%] top-[120px] size-[5px] rounded-full [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--casa-fg)_40%,transparent)]" />
            <span className="absolute left-[53%] top-[150px] size-[3px] rounded-full [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--casa-fg)_35%,transparent)]" />
          </motion.div>
          {/* cylinder shading over glass and liquid */}
          <span className="pointer-events-none absolute inset-0 [background:linear-gradient(90deg,color-mix(in_srgb,var(--casa-bg)_34%,transparent),transparent_28%,transparent_66%,color-mix(in_srgb,var(--casa-bg)_40%,transparent))]" />
          {LEVELS.map((l, k) => (
            <span key={l.name} style={{ top: top(fill(k)) }} className={`absolute right-0 h-[2px] w-4 origin-right rounded-l-full bg-casa-fg transition-[transform,opacity] duration-[var(--dur-base)] ${k === i ? "opacity-80" : "scale-x-[0.6] opacity-30"}`} />
          ))}
          <span className="absolute bottom-7 left-[11px] top-5 w-[5px] rounded-full bg-casa-fg opacity-25 blur-[0.5px]" />
          <span className="absolute bottom-10 right-[9px] top-8 w-[2px] rounded-full bg-casa-fg opacity-15" />
        </div>
        {/* rolled lip of the tube */}
        <div className="absolute -left-[3px] -right-[3px] -top-[3px] h-[7px] rounded-full [box-shadow:inset_0_1px_0_color-mix(in_srgb,var(--casa-fg)_45%,transparent),inset_0_-1px_0_color-mix(in_srgb,var(--casa-fg)_12%,transparent),0_0_0_1px_color-mix(in_srgb,var(--casa-fg)_20%,transparent)]" />
      </div>

      <div aria-hidden className="w-[128px]">
        <span className="text-[13px] text-casa-fg-3">Prioridade</span>
        <motion.div key={now.name} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}>
          <div style={{ color: i > 1 ? liquor(now.heat) : undefined }} className="mt-1 text-[34px] font-semibold leading-none tracking-[-0.04em] text-casa-fg">{now.name}</div>
          <div className="mt-2 text-[14px] text-casa-fg-2">{now.note}</div>
        </motion.div>
      </div>
    </div>
  );
}
