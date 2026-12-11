"use client";

/*
 * ETIQUETAS: store categories as paper hang tags on a twine. A hand passing over
 * the line sets them swinging; the one you pull drops lower, tilts out of the
 * row and turns the accent color, and the shelf above shows its name.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useIdle } from "@/hooks/use-idle";

const SHELF = [
  { name: "Hortifruti", count: 23 },
  { name: "Padaria", count: 12 },
  { name: "Laticínios", count: 8 },
  { name: "Açougue", count: 9 },
  { name: "Bebidas", count: 13 },
];
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, var(${c}) ${p}%, ${to})`;
const PAPER = mix("--foreground", 93, "var(--destructive)");
const DROP = `drop-shadow(0 1px 1px ${mix("--background", 70)}) drop-shadow(0 10px 10px ${mix("--background", 55)})`;
const TAG_SHAPE = "polygon(22% 0, 78% 0, 100% 16%, 100% 100%, 0 100%, 0 16%)";
const SWING = { type: "spring", stiffness: 120, damping: 5 } as const;

function Tag({ i, name, count, on, near, rot, slot }: {
  i: number; name: string; count: number; on: boolean; near: boolean;
  rot: MotionValue<number>; slot: (el: HTMLDivElement | null) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div ref={slot} className="relative flex w-[52px] justify-center">
      <motion.div style={{ rotate: rot }} className="flex origin-top flex-col items-center">
        {/* the loop of string from the twine to the eyelet */}
        <span className="h-[18px] w-px bg-muted-foreground" />
        <motion.div
          animate={{ y: on ? 14 : near ? -3 : 0, rotate: on ? (i % 2 ? -6 : 6) : 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 16 }}
          style={{ filter: DROP }}
          className="relative -mt-[3px] origin-top"
        >
          {/* the string runs into the eyelet, so a pulled tag never comes loose */}
          <span className="absolute -top-[18px] left-1/2 h-[30px] w-px bg-muted-foreground" />
          <div
            style={{ clipPath: TAG_SHAPE, background: on ? "var(--destructive)" : PAPER }}
            className="relative flex h-[112px] w-[50px] flex-col items-center pb-2 pt-[22px] transition-[background-color] duration-[var(--dur-slow)]"
          >
            {/* paper: light from above + a soft fold across the middle */}
            <span className="pointer-events-none absolute inset-0 [background:linear-gradient(180deg,color-mix(in_srgb,var(--background)_0%,transparent),color-mix(in_srgb,var(--background)_14%,transparent)),linear-gradient(180deg,transparent_55%,color-mix(in_srgb,var(--background)_10%,transparent)_56%,transparent_60%)]" />
            {/* punched hole with a metal eyelet */}
            <span className="absolute left-1/2 top-[7px] size-[11px] -translate-x-1/2 rounded-full bg-card [box-shadow:0_0_0_2px_var(--muted-foreground),inset_0_1px_2px_color-mix(in_srgb,var(--background)_80%,transparent)]" />
            <span className="relative flex-1 text-[13px] font-semibold tracking-[-0.01em] text-background [writing-mode:vertical-rl] rotate-180">{name}</span>
            <span className="relative font-mono text-[12px] tabular-nums text-background opacity-80">{count}</span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export interface HangTagsProps {
  /** Só o núcleo: uma etiqueta pendurada que balança com o gesto e acende no toque, sem título nem fileira. */
  core?: boolean;
}

export function HangTags({ core = false }: HangTagsProps = {}) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const slots = React.useRef<(HTMLDivElement | null)[]>([]);
  const r0 = useMotionValue(0), r1 = useMotionValue(0), r2 = useMotionValue(0), r3 = useMotionValue(0), r4 = useMotionValue(0);
  const rots = [r0, r1, r2, r3, r4];
  const shelf = core ? SHELF.slice(0, 1) : SHELF;
  const [sel, setSel] = React.useState(core ? -1 : 0);
  const [near, setNear] = React.useState<number | null>(null);
  const held = React.useRef(false);
  const lastX = React.useRef<number | null>(null);

  const centers = () => slots.current.map((el) => (el ? el.getBoundingClientRect().left + el.offsetWidth / 2 : 0));
  const nearest = (x: number) => {
    const c = centers();
    return c.reduce((best, v, k) => (Math.abs(v - x) < Math.abs(c[best] - x) ? k : best), 0);
  };
  const push = (k: number, v: number) => {
    if (reduce || Math.abs(v) < 12) return;
    animate(rots[k], 0, { ...SWING, velocity: v + rots[k].getVelocity() * 0.5 });
  };
  const breeze = (x: number, dx: number) => centers().forEach((c, k) => push(k, dx * 38 * Math.exp(-(((x - c) / 56) ** 2))));
  const choose = (k: number) => {
    if (core) {
      setSel((s) => (s === k ? -1 : k));
      navigator.vibrate?.(8);
      return;
    }
    if (k === sel) return;
    setSel(k);
    navigator.vibrate?.(8);
  };
  const poke = useIdle(root, () => {
    const k = Math.floor(Math.random() * shelf.length);
    push(k, (Math.random() > 0.5 ? 1 : -1) * 70);
  }, 2200);
  const end = () => {
    if (held.current && near !== null) choose(near);
    held.current = false;
    lastX.current = null;
    setNear(null);
  };
  const now = SHELF[Math.max(0, sel)];

  return (
    <div ref={root} className={core ? "isolate flex h-full min-h-[240px] w-full select-none flex-col items-center justify-center pb-6" : "isolate flex h-full min-h-[320px] w-full select-none flex-col justify-center gap-12 rounded-[var(--r-surface)] bg-card px-5 pb-8 pt-6"}>
      <div aria-live="polite" className={core ? "sr-only" : "flex items-baseline gap-3"}>
        <motion.span
          key={now.name}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="text-[32px] font-semibold leading-none tracking-[-0.045em] text-foreground"
        >
          {now.name}
        </motion.span>
        <span className="text-[14px] text-muted-foreground">{now.count} itens</span>
      </div>

      <div
        data-lab-target
        role="radiogroup"
        aria-label="Categoria"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = true;
          lastX.current = e.clientX;
          poke();
          setNear(nearest(e.clientX));
        }}
        onPointerMove={(e) => {
          poke();
          if (lastX.current !== null) breeze(e.clientX, e.clientX - lastX.current);
          lastX.current = e.clientX;
          if (held.current) setNear(nearest(e.clientX));
        }}
        onPointerUp={end}
        onPointerCancel={end}
        className={core ? "relative w-[88px] origin-top scale-[1.45] touch-none pt-1" : "relative touch-none pt-1"}
      >
        {/* the twine: twisted fibre between two pins */}
        <div className="absolute inset-x-[-6px] top-1 h-[3px] rounded-full [background:repeating-linear-gradient(115deg,var(--muted-foreground)_0_3px,var(--muted-foreground)_3px_5px)] [box-shadow:0_3px_4px_color-mix(in_srgb,var(--background)_60%,transparent)]" />
        <span className="absolute -left-[10px] -top-px size-[9px] rounded-full [background:radial-gradient(circle_at_35%_35%,var(--foreground),var(--muted-foreground))]" />
        <span className="absolute -right-[10px] -top-px size-[9px] rounded-full [background:radial-gradient(circle_at_35%_35%,var(--foreground),var(--muted-foreground))]" />
        <div className={core ? "relative flex justify-center" : "relative flex justify-between"}>
          {shelf.map((s, k) => (
            <div key={s.name} className="relative">
              <Tag i={k} name={s.name} count={s.count} on={k === sel} near={k === near && k !== sel} rot={rots[k]} slot={(el) => (slots.current[k] = el)} />
              <button
                type="button"
                role="radio"
                aria-checked={k === sel}
                aria-label={`${s.name}, ${s.count} itens`}
                tabIndex={k === sel ? 0 : -1}
                onClick={() => choose(k)}
                onKeyDown={(e) => {
                  const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                  if (!d) return;
                  e.preventDefault();
                  const to = (k + d + shelf.length) % shelf.length;
                  choose(to);
                  push(to, d * 120);
                  (e.currentTarget.parentElement?.parentElement?.children[to]?.querySelector("button") as HTMLButtonElement | null)?.focus();
                }}
                className="absolute inset-0 rounded-[6px] outline-none focus-visible:[box-shadow:var(--focus)]"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
