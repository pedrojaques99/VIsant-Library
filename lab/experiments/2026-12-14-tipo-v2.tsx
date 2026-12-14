/*
 * TIPO v2: the same tray of wood type, now with no words at all. Each block is
 * carved with a task status icon instead of a letter (to do, doing, review,
 * done, paused). The block under your pointer jumps up out of the line already
 * inked; let go and it prints its mark on the paper above, the only thing on
 * the page besides the tray.
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useIdle } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-14-tipo-v2",
  date: "2026-12-14",
  title: "Tipo v2",
  label: "TIPO",
  hint: "move over the blocks · click to stamp a status",
  hintTouch: "arraste pelos tipos e solte num",
  formula: "i = ⌊x / (w/5)⌋ · lift = −13 (k 520 c 24) · print: scale 1.14 → 1 (k 700 c 32)",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "revisão de 2026-12-02-tipo (aprovada) a pedido do dono: tirar os rótulos de cima e trocar o peso da fonte por ícone. mantém o estilo físico da original.",
  revisionOf: "2026-12-02-tipo",
  revisionNote: "“Tirar os labels de cima” = saem o título de exemplo e o nome do peso; “sem ser mudar type, um icon” = os tipos deixam de ser a letra em cinco pesos e viram cinco ícones de status de tarefa entalhados na madeira, e o único resultado na página é a marca que o tipo escolhido imprime no papel.",
  catalogo: {
    nome: "status-blocks",
    titulo: "Status em tipos de madeira",
    descricao: "Escolher o status de uma tarefa entre cinco tipos de madeira com ícone entalhado: o bloco sob o dedo salta já entintado e, ao soltar, imprime a marca no papel.",
    tags: ["status", "tarefa", "ícone", "seletor", "madeira", "kanban"],
    familia: "controles",
    quando: "Detalhe de tarefa, card de kanban ou revisão em que o status é um entre poucos e reconhecível pelo ícone.",
    evite: "Status personalizados com nome longo ou mais de seis opções, que pedem uma lista com texto.",
  },
};

const STATUS = [
  { name: "A fazer", d: <circle cx="12" cy="12" r="7.5" /> },
  { name: "Fazendo", d: <><circle cx="12" cy="12" r="7.5" /><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" stroke="none" /></> },
  { name: "Em revisão", d: <><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" /><circle cx="12" cy="12" r="2.4" fill="currentColor" /></> },
  { name: "Feito", d: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  { name: "Pausado", d: <path d="M9 6.5v11M15 6.5v11" /> },
];
const N = STATUS.length;
const wood = (p: number, to: string) => `color-mix(in oklab, var(--wood) ${p}%, ${to})`;
const SIDE = `linear-gradient(180deg, ${wood(50, "black")}, ${wood(30, "black")})`;
const FACE = `linear-gradient(168deg, ${wood(64, "white")}, ${wood(82, "white")} 45%, ${wood(86, "black")})`;
const EDGE = `inset 0 1.5px 0 ${wood(35, "white")}, inset 1px 0 0 ${wood(60, "white")}, inset -1px -2px 0 ${wood(62, "black")}`;
const Icon = ({ k, className, style }: { k: number; className?: string; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" className={className} style={style}>
    {STATUS[k].d}
  </svg>
);
const GLYPH = "absolute left-1/2 top-[calc(50%-6px)] size-[58%] -translate-x-1/2 -translate-y-1/2";

function Block({ k, up }: { k: number; up: boolean }) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : ({ type: "spring", stiffness: 520, damping: 24 } as const);
  return (
    <motion.span initial={false} animate={{ y: up ? -13 : 0, rotate: up ? -1.5 : 0 }} transition={t} className="relative block h-full w-full">
      <span aria-hidden className="absolute inset-x-0 -bottom-2 top-3 rounded-[5px]" style={{ background: SIDE }} />
      <span aria-hidden className="absolute inset-x-0 bottom-3 top-0 overflow-hidden rounded-[5px]" style={{ background: FACE, boxShadow: EDGE }}>
        <svg className="absolute inset-0 size-full opacity-60 mix-blend-multiply">
          <rect width="100%" height="100%" filter="url(#tipo2-grain)" />
        </svg>
      </span>
      <Icon k={k} className={GLYPH} style={{ color: wood(40, "black"), filter: `drop-shadow(0 1px 0 ${wood(45, "white")})` }} />
      <Icon k={k} className={`${GLYPH} transition-opacity duration-[var(--dur-fast)] ${up ? "opacity-100" : "opacity-0"}`} style={{ color: wood(6, "black") }} />
    </motion.span>
  );
}

export default function TipoV2({ core = false }: { /** Só o núcleo: os tipos na bandeja, sem a marca impressa. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(1);
  const [over, setOver] = React.useState(1);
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
    <div className={`flex h-full w-full flex-col items-center justify-center [--wood:color-mix(in_oklab,var(--chart-5)_76%,var(--muted-foreground))] dark:[--wood:color-mix(in_oklab,var(--chart-3)_76%,var(--muted-foreground))] ${core ? "" : "gap-8 rounded-[var(--r-surface)] bg-card p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="tipo2-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.42 0.012" numOctaves={3} seed={4} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 -0.28" />
        </filter>
        <filter id="tipo2-ink">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} seed={2} />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </svg>
      {!core && (
        <div className="relative grid size-[88px] place-items-center text-foreground">
          <AnimatePresence initial={false}>
            <motion.span
              key={picked}
              className="absolute inset-0"
              initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 1.14 }}
              animate={{ opacity: 0.92, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 700, damping: 32 }}
            >
              <Icon k={picked} className="size-full" style={{ filter: "url(#tipo2-ink)" }} />
            </motion.span>
          </AnimatePresence>
          <span aria-live="polite" className="sr-only">{STATUS[picked].name}</span>
        </div>
      )}
      <div
        ref={ref}
        role="radiogroup"
        aria-label="Status da tarefa"
        data-lab-target=""
        className="relative flex w-full max-w-[340px] cursor-pointer touch-none select-none gap-1.5 pt-4"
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
        {STATUS.map((s, k) => (
          <button
            key={s.name}
            type="button"
            role="radio"
            aria-checked={picked === k}
            aria-label={s.name}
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
            className="relative aspect-[5/7] min-w-0 flex-1 cursor-pointer rounded-[6px] outline-none focus-visible:[box-shadow:var(--focus)]"
          >
            <Block k={k} up={over === k} />
          </button>
        ))}
        <span aria-hidden className="pointer-events-none absolute -bottom-2 -left-1 -right-1 h-3.5 rounded-[5px] [background:linear-gradient(180deg,color-mix(in_oklab,var(--wood)_30%,black),color-mix(in_oklab,var(--wood)_14%,black))] [box-shadow:inset_0_1px_0_color-mix(in_oklab,var(--wood)_60%,transparent)]" />
      </div>
    </div>
  );
}
