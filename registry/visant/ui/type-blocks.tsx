"use client";

/*
 * TIPO: five wood type blocks in a composing tray, one per font weight. The block
 * under your pointer jumps up out of the line with its letter inked, and the
 * headline above is set in that weight; let go and the weight stays.
 */
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useIdle } from "@/hooks/use-idle";

const WEIGHTS = [
  { w: 200, name: "Extraleve" },
  { w: 375, name: "Normal" },
  { w: 550, name: "Médio" },
  { w: 725, name: "Negrito" },
  { w: 900, name: "Preto" },
];
const N = WEIGHTS.length;
const wood = (p: number, to: string) => `color-mix(in oklab, var(--wood) ${p}%, ${to})`;
const SIDE = `linear-gradient(180deg, ${wood(50, "black")}, ${wood(30, "black")})`;
const FACE = `linear-gradient(168deg, ${wood(64, "white")}, ${wood(82, "white")} 45%, ${wood(86, "black")})`;
const EDGE = `inset 0 1.5px 0 ${wood(35, "white")}, inset 1px 0 0 ${wood(60, "white")}, inset -1px -2px 0 ${wood(62, "black")}`;
const GLYPH = "absolute inset-x-0 bottom-3 top-0 grid place-items-center text-[clamp(34px,11vw,48px)] leading-none";

function Block({ k, up }: { k: number; up: boolean }) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : ({ type: "spring", stiffness: 520, damping: 24 } as const);
  const weight = { fontWeight: WEIGHTS[k].w };
  return (
    <motion.span initial={false} animate={{ y: up ? -13 : 0, rotate: up ? -1.5 : 0 }} transition={t} className="relative block h-full w-full">
      {/* the body under the face: the depth of the block */}
      <span aria-hidden className="absolute inset-x-0 -bottom-2 top-3 rounded-[5px]" style={{ background: SIDE }} />
      <span aria-hidden className="absolute inset-x-0 bottom-3 top-0 overflow-hidden rounded-[5px]" style={{ background: FACE, boxShadow: EDGE }}>
        <svg className="absolute inset-0 size-full opacity-60 mix-blend-multiply">
          <rect width="100%" height="100%" filter="url(#tipo-grain)" />
        </svg>
      </span>
      <span aria-hidden className={GLYPH} style={{ ...weight, color: wood(40, "black"), textShadow: `0 1px 0 ${wood(45, "white")}` }}>a</span>
      <span aria-hidden className={`${GLYPH} transition-opacity duration-[var(--dur-fast)] ${up ? "opacity-100" : "opacity-0"}`} style={{ ...weight, color: wood(6, "black") }}>a</span>
    </motion.span>
  );
}

export function TypeBlocks({ core = false }: { /** Só o núcleo: os tipos na bandeja, sem o título nem o nome do peso. */ core?: boolean } = {}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(3);
  const [over, setOver] = React.useState(3);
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
    <div className={`flex h-full w-full flex-col justify-center [--wood:color-mix(in_oklab,var(--chart-5)_76%,var(--muted-foreground))] dark:[--wood:color-mix(in_oklab,var(--chart-3)_76%,var(--muted-foreground))] ${core ? "" : "gap-9 rounded-[var(--r-surface)] bg-card p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="tipo-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.42 0.012" numOctaves={3} seed={4} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.9 0 0 0 -0.28" />
        </filter>
      </svg>
      {!core && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-[clamp(30px,9vw,44px)] leading-[1.05] tracking-[-0.03em] text-foreground" style={{ fontWeight: WEIGHTS[over].w }}>
            Que bom te ver
          </p>
          <span aria-live="polite" className="text-[13px] text-muted-foreground">{WEIGHTS[picked].name}, {WEIGHTS[picked].w}</span>
        </div>
      )}
      <div
        ref={ref}
        role="radiogroup"
        aria-label="Peso da fonte"
        data-lab-target=""
        className="relative flex w-full cursor-pointer touch-none select-none gap-1.5 pt-4"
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
        {WEIGHTS.map((m, k) => (
          <button
            key={m.w}
            type="button"
            role="radio"
            aria-checked={picked === k}
            aria-label={`${m.name}, ${m.w}`}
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
            className={`relative min-w-0 flex-1 cursor-pointer rounded-[6px] outline-none focus-visible:[box-shadow:var(--focus)] ${core ? "aspect-[1/2]" : "aspect-[5/8]"}`}
          >
            <Block k={k} up={over === k} />
          </button>
        ))}
        {/* the tray lip the blocks stand behind */}
        <span aria-hidden className="pointer-events-none absolute -bottom-2 -left-1 -right-1 h-3.5 rounded-[5px] [background:linear-gradient(180deg,color-mix(in_oklab,var(--wood)_30%,black),color-mix(in_oklab,var(--wood)_14%,black))] [box-shadow:inset_0_1px_0_color-mix(in_oklab,var(--wood)_60%,transparent)]" />
      </div>
    </div>
  );
}
