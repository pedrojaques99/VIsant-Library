"use client";

/*
 * LEQUE: a printer's swatch fan riveted at the base. Run the pointer across it and
 * the strips part around the one under your hand; let go on one and the calendar
 * event beside it takes that color, so you pick a color by seeing it on paper.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useIdle } from "@/hooks/use-idle";

const INK = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];
const N = INK.length;
const STEP = 22;
const FROM = -((N - 1) * STEP) / 2;
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, var(${c}) ${p}%, ${to})`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const PAPER = mix("--foreground", 90, "var(--card)");
const LIFT = `inset 0 1px 0 ${mix("--foreground", 40)}, 0 1px 1px ${mix("--background", 70)}, 0 12px 20px -10px ${mix("--background", 90)}`;

function Strip({ k, f, on }: { k: number; f: MotionValue<number>; on: boolean }) {
  const rotate = useTransform(f, (v) => FROM + STEP * k + 8 * clamp(k - v, -1, 1));
  const y = useTransform(f, (v) => -12 * Math.max(0, 1 - Math.abs(k - v)));
  return (
    <motion.div style={{ rotate, zIndex: k }} className="absolute bottom-4 left-1/2 -ml-5 h-[170px] w-10 origin-[50%_calc(100%-16px)]">
      <motion.div style={{ y, boxShadow: LIFT, background: PAPER }} className="flex h-full flex-col overflow-hidden rounded-[9px]">
        <div style={{ background: `linear-gradient(180deg, ${mix(INK[k], 86, "var(--foreground)")}, var(${INK[k]}) 30%, ${mix(INK[k], 82, "var(--background)")})` }} className="h-[58%]" />
        <span className="mt-2 text-center font-mono text-[12px] leading-none text-background">{String(k + 1).padStart(2, "0")}</span>
        <span className={`mx-auto mt-2 size-1.5 rounded-full bg-background transition-opacity duration-[var(--dur-base)] ${on ? "opacity-80" : "opacity-0"}`} />
              </motion.div>
    </motion.div>
  );
}

export function SwatchFan({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const fan = React.useRef<HTMLDivElement>(null);
  const [sel, setSel] = React.useState(1);
  const target = useMotionValue(1);
  const spring = useSpring(target, { stiffness: 140, damping: 15 });
  const f = reduce ? target : spring;
  const held = React.useRef(false);
  const tour = React.useRef(1);

  const at = (x: number, y: number) => {
    const r = fan.current?.getBoundingClientRect();
    if (!r) return target.get();
    const deg = (Math.atan2(x - (r.left + r.width / 2), r.bottom - 32 - y) * 180) / Math.PI;
    return clamp((deg - FROM) / STEP, 0, N - 1);
  };
  const pick = (k: number) => {
    const to = clamp(Math.round(k), 0, N - 1);
    target.set(to);
    if (to !== sel) navigator.vibrate?.(6);
    setSel(to);
  };
  const poke = useIdle(fan, () => {
    tour.current = (tour.current + 1) % (N * 2 - 2);
    pick(tour.current < N ? tour.current : N * 2 - 2 - tour.current);
  }, 2200);

  return (
    <div className="relative isolate flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-[var(--r-surface)] bg-card px-5 py-4">
      <div
        ref={fan}
        role="slider"
        aria-label="Cor da agenda"
        aria-valuemin={1}
        aria-valuemax={N}
        aria-valuenow={sel + 1}
        aria-valuetext={`Cor ${sel + 1} de ${N}`}
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = true;
          poke();
          target.set(at(e.clientX, e.clientY));
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && !held.current) return;
          poke();
          target.set(at(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => {
          held.current = false;
          pick(at(e.clientX, e.clientY));
        }}
        onPointerCancel={() => {
          held.current = false;
          target.set(sel);
        }}
        onKeyDown={(e) => {
          const keys: Record<string, number> = { ArrowRight: sel + 1, ArrowUp: sel + 1, ArrowLeft: sel - 1, ArrowDown: sel - 1, Home: 0, End: N - 1 };
          if (!(e.key in keys)) return;
          e.preventDefault();
          poke();
          pick(keys[e.key]);
        }}
        data-lab-target
        className="relative h-[196px] w-[250px] shrink-0 cursor-pointer touch-none select-none rounded-[var(--r-surface)] outline-none focus-visible:[box-shadow:var(--focus)]"
      >
        <div style={{ background: `var(${INK[sel]})` }} className="absolute bottom-0 left-1/2 h-10 w-56 -translate-x-1/2 rounded-[50%] opacity-25 blur-[22px] transition-[background-color] duration-[var(--dur-slow)]" />
        {INK.map((c, k) => (
          <Strip key={c} k={k} f={f} on={k === sel} />
        ))}
        {/* the rivet that holds the deck */}
        <span className="absolute bottom-[24px] left-1/2 z-10 size-4 -translate-x-1/2 rounded-full [background:radial-gradient(circle_at_35%_30%,var(--foreground),color-mix(in_srgb,var(--foreground)_45%,var(--background))_55%,var(--background))] [box-shadow:0_1px_2px_color-mix(in_srgb,var(--background)_80%,transparent)]" />
      </div>

      {!core && (
        <div aria-hidden className="w-full max-w-[250px]">
          <span className="sr-only">Cor da agenda</span>
          <div style={{ background: mix(INK[sel], 22), borderColor: `var(${INK[sel]})` }} className="rounded-[10px] border-l-[3px] px-3.5 py-2.5 sm:mt-2 sm:py-3 transition-[background-color,border-color] duration-[var(--dur-base)]">
            <div className="text-[15px] font-medium leading-tight text-foreground">Revisão com o cliente</div>
            <div className="mt-1 text-[13px] text-muted-foreground">qui · 14h às 15h</div>
          </div>
          <div style={{ background: mix(INK[sel], 14), borderColor: mix(INK[sel], 60) }} className="mt-1.5 hidden rounded-[10px] border-l-[3px] px-3.5 py-2 text-[13px] text-muted-foreground transition-[background-color,border-color] duration-[var(--dur-base)]">
            Entrega das peças · 17h
          </div>
        </div>
      )}
    </div>
  );
}
