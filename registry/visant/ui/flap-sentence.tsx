"use client";

/*
 * FRASE: a scheduling rule written as one sentence, with split-flap tiles set
 * where the choices are. Swipe a tile and its flap falls to the next value, so
 * what you read is exactly what will be saved, with no form to translate.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

const STEP = 24; // px of scroll per value: a short flick turns one flap
const SLOTS = [
  { name: "Frequência", values: ["todo dia", "toda semana", "todo mês"], first: 1, width: 124 },
  { name: "Horário", values: ["07:00", "09:00", "12:00", "18:00"], first: 1, width: 78 },
  { name: "Canal", values: ["e-mail", "WhatsApp", "Slack"], first: 0, width: 106 },
];
const mix = (c: string, p: number) => `color-mix(in srgb, var(${c}) ${p}%, transparent)`;
const CASE = `0 0 0 1px ${mix("--background", 70)}, inset 0 1px 0 ${mix("--foreground", 16)}, 0 4px 10px ${mix("--background", 80)}, 0 20px 30px -16px ${mix("--background", 95)}`;
const TILE = `0 1px 0 ${mix("--foreground", 14)}, 0 3px 5px ${mix("--background", 90)}, 0 8px 12px -6px ${mix("--background", 90)}`;

/** One half of a tile: the word is full height, the half clips it. */
function Half({ text, top }: { text: string; top: boolean }) {
  return (
    <span className={`absolute inset-x-0 h-1/2 overflow-hidden ${top ? "top-0 rounded-t-[8px] [background:linear-gradient(180deg,color-mix(in_srgb,var(--foreground)_16%,var(--muted)),var(--muted))]" : "bottom-0 rounded-b-[8px] [background:linear-gradient(180deg,var(--card),color-mix(in_srgb,var(--foreground)_8%,var(--card)))]"}`}>
      <span className={`absolute inset-x-0 flex h-[44px] items-center justify-center whitespace-nowrap font-mono text-[13px] font-semibold uppercase tracking-wide text-foreground ${top ? "top-0" : "bottom-0"}`}>{text}</span>
    </span>
  );
}

function Flap({ slot, value, onValue, target }: { slot: (typeof SLOTS)[number]; value: number; onValue: (i: number) => void; target?: boolean }) {
  const reduce = useReducedMotion();
  const { values, width, name } = slot;
  const last = values.length - 1;
  const ref = React.useRef<HTMLDivElement>(null);
  const [page, setPage] = React.useState(slot.first);
  const p = useMotionValue(slot.first);
  const frac = useTransform(p, (v) => (reduce ? 0 : v - Math.floor(v)));
  const upper = useTransform(frac, (f) => (f < 0.5 ? -180 * f : -90));
  const lower = useTransform(frac, (f) => (f >= 0.5 ? 180 * (1 - f) : 90));
  const upperOn = useTransform(frac, (f) => (f < 0.5 ? 1 : 0));
  const lowerOn = useTransform(frac, (f) => (f >= 0.5 ? 1 : 0));

  React.useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = slot.first * STEP;
  }, [slot.first]);

  const go = (i: number) => ref.current?.scrollTo({ top: i * STEP, behavior: reduce ? "auto" : "smooth" });
  const now = values[reduce ? value : page];
  const next = values[Math.min((reduce ? value : page) + (reduce ? 0 : 1), last)];

  return (
    <span style={{ width, boxShadow: TILE }} className="relative mx-0.5 inline-block h-[44px] rounded-[8px] align-middle [perspective:240px]">
      <span aria-hidden>
        <Half text={next} top />
        <Half text={now} top={false} />
        <motion.span style={{ rotateX: upper, opacity: upperOn }} className="absolute inset-x-0 top-0 h-1/2 origin-bottom [backface-visibility:hidden]">
          <span className="relative block h-[44px]"><Half text={now} top /></span>
        </motion.span>
        <motion.span style={{ rotateX: lower, opacity: lowerOn }} className="absolute inset-x-0 bottom-0 h-1/2 origin-top [backface-visibility:hidden]">
          <span className="absolute inset-x-0 bottom-0 block h-[44px]"><Half text={next} top={false} /></span>
        </motion.span>
        {/* hinge: the slit and the two pins */}
        <span className="absolute inset-x-0 top-1/2 h-px bg-background opacity-60" />
        <span className="absolute -left-[2px] top-1/2 -mt-[4px] h-[8px] w-[4px] rounded-full bg-muted-foreground" />
        <span className="absolute -right-[2px] top-1/2 -mt-[4px] h-[8px] w-[4px] rounded-full bg-muted-foreground" />
      </span>
      {/* the native scroller on top is the only thing the finger touches */}
      <div
        ref={ref}
        data-lab-target={target ? "" : undefined}
        role="spinbutton"
        tabIndex={0}
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={value}
        aria-valuetext={values[value]}
        onScroll={(e) => {
          const v = Math.max(0, Math.min(last, e.currentTarget.scrollTop / STEP));
          p.set(v);
          setPage(Math.floor(v));
          const i = Math.round(v);
          if (i !== value) {
            onValue(i);
            navigator.vibrate?.(5);
          }
        }}
        onClick={() => go(value === last ? 0 : value + 1)}
        onKeyDown={(e) => {
          const to = e.key === "ArrowUp" ? value + 1 : e.key === "ArrowDown" ? value - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
          if (to === null) return;
          e.preventDefault();
          go(Math.max(0, Math.min(last, to)));
        }}
        className="absolute inset-x-0 -inset-y-1.5 cursor-ns-resize touch-pan-y snap-y snap-mandatory overflow-y-scroll overscroll-contain rounded-[8px] outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)]"
      >
        <div className="relative" style={{ height: 56 + last * STEP }}>
          {values.map((v, i) => (
            <span key={v} aria-hidden style={{ top: i * STEP }} className="absolute left-0 h-px w-full snap-start" />
          ))}
        </div>
      </div>
    </span>
  );
}

export interface FlapSentenceProps {
  /** Só o núcleo: uma plaqueta split-flap sozinha (o horário), sem a frase, o estojo nem o botão de salvar. */
  core?: boolean;
}

export function FlapSentence({ core = false }: FlapSentenceProps = {}) {
  const [picked, setPicked] = React.useState(() => SLOTS.map((s) => s.first));
  const [saved, setSaved] = React.useState<string | null>(null);
  const rule = SLOTS.map((s, i) => s.values[picked[i]]);
  const key = rule.join("|");
  const done = saved === key;
  const flap = (i: number) => (
    <Flap slot={SLOTS[i]} value={picked[i]} target={i === 0} onValue={(v) => setPicked((old) => old.map((o, j) => (j === i ? v : o)))} />
  );

  if (core)
    return (
      <div className="isolate flex h-full min-h-[240px] w-full select-none items-center justify-center">
        <div className="scale-[1.9]">
          <Flap slot={SLOTS[1]} value={picked[1]} target onValue={(v) => setPicked((old) => old.map((o, j) => (j === 1 ? v : o)))} />
        </div>
      </div>
    );

  return (
    <div className="isolate flex h-full min-h-[280px] w-full select-none items-center justify-center rounded-[var(--r-surface)] bg-card p-2">
      <div style={{ boxShadow: CASE }} className="w-full max-w-[300px] rounded-[18px] p-4 [background:linear-gradient(165deg,var(--muted),var(--background))]">
        <div className="text-[17px] leading-[56px] text-muted-foreground">
          Enviar o relatório {flap(0)} às {flap(1)} por {flap(2)}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <span aria-live="polite" className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            <span className={`size-[7px] rounded-full ${done ? "bg-[var(--chart-2)] [box-shadow:0_0_8px_var(--chart-2)]" : "bg-border"}`} />
            {done ? "rotina salva" : "não salva"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSaved(key);
              navigator.vibrate?.([8, 30, 8]);
            }}
            disabled={done}
            style={{ boxShadow: TILE }}
            className="h-11 rounded-[var(--r-control)] bg-foreground px-4 font-mono text-[11px] uppercase tracking-wider text-background outline-none transition-transform focus-visible:[box-shadow:var(--focus)] active:translate-y-px disabled:opacity-40"
          >
            {done ? "Salva" : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}
