"use client";

/*
 * TOM: pick the shade of a product from a quiet index of names. Sweep the list
 * (mouse over it, finger along it) and a small dot rides beside the name you
 * are on while the stage beside it shows only that one shade, large, on its
 * own. Letting go keeps it. One object at a time: no grid of chips, no ring
 * around a swatch, the name is the control and the colour is the answer.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useIdle } from "@/hooks/use-idle";

const m = (a: number, x: string, y: string) => `color-mix(in oklab, ${x} ${a}%, ${y})`;
const R = "var(--destructive)";
const SHADES = [
  { name: "Rosa seco", fill: m(42, R, "white") },
  { name: "Argila", fill: m(55, m(50, R, "var(--chart-5)"), "white") },
  { name: "Coral", fill: m(78, m(60, R, "var(--chart-5)"), "white") },
  { name: "Tijolo", fill: m(72, R, "black") },
  { name: "Cacau", fill: m(38, R, "black") },
  { name: "Vinho", fill: m(52, m(85, R, "var(--chart-4)"), "black") },
];
const N = SHADES.length;
const clamp = (v: number) => Math.max(0, Math.min(N - 1, v));

export function ShadeIndex({ core = false }: { /** Só o núcleo: índice e palco, sem preço nem botão. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const list = React.useRef<HTMLDivElement>(null);
  const [kept, setKept] = React.useState(1);
  const [at, setAt] = React.useState(1);
  const down = React.useRef(false);
  const row = core ? 34 : 32; // px per name
  const f = useSpring(1, { stiffness: 520, damping: 38 });
  const dotY = useTransform(f, (v) => v * row);
  const breath = useSpring(1, { stiffness: 300, damping: 24 });

  const show = React.useCallback(
    (i: number) => {
      setAt(i);
      if (reduce) return f.jump(i);
      f.set(i);
      breath.jump(0.94);
      breath.set(1);
    },
    [f, breath, reduce],
  );
  const poke = useIdle(list, () => show((at + 1) % N), 2400);
  const idx = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(Math.floor(((e.clientY - r.top) / r.height) * N));
  };
  const keep = (i: number) => {
    if (i !== kept) navigator.vibrate?.(6);
    setKept(i);
    show(i);
  };
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" && !down.current) return;
    poke();
    const i = idx(e);
    if (i !== at) show(i);
  };

  return (
    <div className={`flex h-full w-full items-center ${core ? "justify-center gap-7 px-4" : "flex-col items-stretch gap-5 rounded-[var(--r-surface)] bg-card p-5"}`}>
      <div className={`flex items-center ${core ? "gap-7" : "justify-between gap-5"}`}>
        {/* the index: names only, a dot beside the one on stage */}
        <div
          ref={list}
          role="radiogroup"
          aria-label="Tom"
          data-lab-target=""
          className="relative cursor-pointer touch-none select-none py-1 pl-5"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            down.current = true;
            poke();
            show(idx(e));
          }}
          onPointerMove={move}
          onPointerUp={(e) => ((down.current = false), keep(idx(e)))}
          onPointerCancel={() => ((down.current = false), show(kept))}
        >
          <motion.span aria-hidden style={{ y: dotY, height: row }} className="absolute left-1 top-1 flex items-center">
            <span className="size-[7px] rounded-full bg-foreground" />
          </motion.span>
          {SHADES.map((s, i) => (
            <button
              key={s.name}
              type="button"
              role="radio"
              aria-checked={kept === i}
              tabIndex={kept === i ? 0 : -1}
              style={{ height: row }}
              onFocus={() => show(i)}
              onClick={(e) => e.detail === 0 && keep(i)}
              onKeyDown={(e) => {
                const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                const j = (i + d + N) % N;
                keep(j);
                (e.currentTarget.parentElement?.querySelectorAll("button")[j] as HTMLElement | undefined)?.focus();
              }}
              className={`flex w-full items-center whitespace-nowrap rounded-[6px] text-left tracking-[-0.01em] outline-none transition-colors duration-[var(--dur-base)] focus-visible:[box-shadow:var(--focus)] ${core ? "text-[17px]" : "text-[16px]"} ${i === at ? "text-foreground" : "text-muted-foreground"}`}
            >
              {s.name}
            </button>
          ))}
        </div>
        {/* the stage: one shade, alone, large, cut like the tip of the product */}
        <motion.div
          aria-hidden
          style={{ scale: breath, backgroundColor: SHADES[at].fill }}
          className={`shrink-0 origin-bottom rounded-b-[44px] rounded-t-[10px] transition-[background-color] duration-[var(--dur-slow)] ease-[var(--ease-out)] [clip-path:polygon(0_26%,100%_0,100%_100%,0_100%)] ${core ? "h-[184px] w-[80px]" : "h-[clamp(150px,44vw,196px)] w-[clamp(66px,19vw,86px)]"}`}
        />
      </div>
      {!core && (
        <div className="flex items-end justify-between gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-1">
            <span aria-live="polite" className="text-[22px] font-medium leading-none tracking-[-0.03em] text-foreground">{SHADES[kept].name}</span>
            <span className="text-[13px] text-muted-foreground">Batom cremoso · R$ 89</span>
          </div>
          <button type="button" className="h-11 shrink-0 rounded-[var(--r-control)] bg-primary px-4 text-[13px] font-medium text-primary-foreground outline-none transition-transform duration-[var(--dur-press)] focus-visible:[box-shadow:var(--focus)] active:scale-[0.97]">
            Adicionar
          </button>
        </div>
      )}
    </div>
  );
}
