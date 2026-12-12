"use client";

/*
 * FIO: set the level that should warn you by dragging a taut wire across a row of
 * glass tubes, one per day, each filled with light. Every tube that does not reach
 * the wire loses its light and turns to ink, so the limit is chosen by seeing which
 * days would have warned you. The wire bows with the speed of the drag and hums
 * back to straight when it lands on the next whole step.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

const DAYS = [82, 70, 54, 38, 27, 64, 91, 76, 58, 43, 31, 68];
const STEP = 5;
const MIN = 10;
const MAX = 90;
const H = 208;
const mix = (c: string, p: number, to: string) => `color-mix(in oklab, var(${c}) ${p}%, ${to})`;
const LIGHT = `linear-gradient(0deg, var(--warm), ${mix("--warm", 62, "white")} 38%, ${mix("--sky", 58, "white")} 62%, ${mix("--sky", 92, "white")})`;
const GLASS = `inset 0 0 0 1px ${mix("--foreground", 11, "transparent")}, inset 0 8px 10px -8px ${mix("--foreground", 26, "transparent")}`;
const METAL = `radial-gradient(circle at 34% 28%, white, ${mix("--muted-foreground", 45, "white")} 34%, ${mix("--muted-foreground", 80, "black")} 78%, ${mix("--muted-foreground", 60, "white")})`;
const yOf = (v: number) => H * (1 - v / 100);

function Tube({ v, low }: { v: number; low: boolean }) {
  return (
    <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)]">
      <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-full" style={{ height: `${v}%` }}>
        <span className="absolute inset-x-0 bottom-0" style={{ height: H, background: LIGHT }} />
        <span className={`absolute inset-0 bg-foreground transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] ${low ? "opacity-100" : "opacity-0"}`} />
      </div>
      <span className="absolute inset-0 rounded-full" style={{ boxShadow: GLASS }} />
      <span className="absolute bottom-3 left-[18%] top-3 w-[14%] rounded-full bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,white_55%,transparent)_20%,transparent_75%)]" />
    </div>
  );
}

export function AlertWire({ core = false }: { /** Só o núcleo: os tubos e o fio, sem o número nem a legenda. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [limit, setLimit] = React.useState(45);
  const y = useSpring(yOf(45), { stiffness: 520, damping: 34 });
  const pull = useMotionValue(0);
  const bow = useSpring(pull, { stiffness: 420, damping: 9 });
  const d = useTransform(bow, (b) => `M0 20 Q50 ${20 + b * 2} 100 20`);
  const drag = React.useRef<{ y: number; from: number; lastY: number; lastT: number } | null>(null);

  const go = (raw: number) => {
    const v = Math.max(MIN, Math.min(MAX, Math.round(raw / STEP) * STEP));
    if (v !== limit) navigator.vibrate?.(4);
    setLimit(v);
    if (reduce) y.jump(yOf(v));
    else y.set(yOf(v));
  };
  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, from: limit, lastY: e.clientY, lastT: e.timeStamp };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const speed = ((e.clientY - g.lastY) / Math.max(1, e.timeStamp - g.lastT)) * 16;
    g.lastY = e.clientY;
    g.lastT = e.timeStamp;
    if (!reduce) pull.set(Math.max(-9, Math.min(9, -speed)));
    go(g.from - ((e.clientY - g.y) / H) * 100);
  };
  const onUp = () => {
    drag.current = null;
    pull.set(0);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const to: Record<string, number> = { ArrowUp: limit + STEP, ArrowRight: limit + STEP, ArrowDown: limit - STEP, ArrowLeft: limit - STEP, Home: MIN, End: MAX };
    if (!(e.key in to)) return;
    e.preventDefault();
    go(to[e.key]);
  };
  const low = DAYS.filter((v) => v < limit).length;
  const days = low === 1 ? "1 dia" : `${low} dias`;

  return (
    <div className={`flex w-full flex-col justify-center [--sky:var(--chart-2)] [--warm:var(--chart-5)] dark:[--sky:var(--chart-1)] dark:[--warm:var(--chart-3)] ${core ? "h-full" : "gap-6 rounded-[var(--r-surface)] bg-card p-5"}`}>
      {!core && (
        <div className="flex flex-col gap-1">
          <p className="m-0 text-[clamp(26px,7.5vw,34px)] leading-[1.08] tracking-[-0.03em] text-muted-foreground">
            Avisar abaixo de <span className="whitespace-nowrap text-foreground [font-variant-numeric:tabular-nums]">{limit} peças</span>
          </p>
          <span aria-live="polite" className="text-[13px] text-muted-foreground">{low ? `Teria avisado em ${days} dos últimos ${DAYS.length}` : `Nenhum aviso nos últimos ${DAYS.length} dias`}</span>
        </div>
      )}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Limite do aviso de estoque"
        aria-orientation="vertical"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={limit}
        aria-valuetext={`${limit} peças, ${days} abaixo`}
        data-lab-target=""
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        className="relative w-full cursor-grab touch-none select-none rounded-[var(--r-control)] outline-none active:cursor-grabbing focus-visible:[box-shadow:var(--focus)]"
        style={{ height: H }}
      >
        <div aria-hidden className="absolute inset-y-0 left-3 right-3 flex gap-[5px]">
          {DAYS.map((v, i) => <Tube key={i} v={v} low={v < limit} />)}
        </div>
        <motion.div aria-hidden style={{ y }} className="absolute inset-x-0 top-0 h-0">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-2 -top-5 h-10 w-[calc(100%-16px)] overflow-visible">
            <motion.path d={d} transform="translate(0 2.5)" fill="none" vectorEffect="non-scaling-stroke" className="stroke-[color-mix(in_oklab,black_26%,transparent)]" strokeWidth={2} />
            <motion.path d={d} fill="none" vectorEffect="non-scaling-stroke" className="stroke-foreground" strokeWidth={1.5} />
          </svg>
          {["-left-1", "-right-1"].map((side) => (
            <span key={side} className={`absolute -top-3 size-6 rounded-full [box-shadow:0_1px_2px_color-mix(in_oklab,black_40%,transparent),0_4px_8px_color-mix(in_oklab,black_22%,transparent)] ${side}`} style={{ background: METAL }} />
          ))}
        </motion.div>
      </div>
    </div>
  );
}
