"use client";

/*
 * PRIORIDADE: a glass vial whose dose is the task's priority. Run the pointer up
 * the glass and the liquid flows to the nearest mark, redder as it climbs, so
 * urgency reads from across the room without a single badge.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useIdle } from "@/hooks/use-idle";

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
const liquor = (heat: number) => mix("--destructive", heat, "var(--muted-foreground)");
const GLASS = `inset 6px 0 10px -6px ${mix("--foreground", 30)}, inset -4px 0 8px -5px ${mix("--foreground", 22)}, inset 0 -10px 18px -12px ${mix("--foreground", 28)}, 0 0 0 1px ${mix("--foreground", 14)}, 0 18px 30px -18px ${mix("--background", 90)}`;

export interface PriorityVialProps {
  /** Só o núcleo: o frasco enchendo e esvaziando, sem o nome da prioridade ao lado nem a superfície do cartão. */
  core?: boolean;
}

export function PriorityVial({ core = false }: PriorityVialProps = {}) {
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
      className={`relative isolate flex h-full min-h-[300px] w-full cursor-ns-resize touch-none select-none items-center justify-center gap-8 overflow-hidden rounded-[var(--r-surface)] ${core ? "" : "bg-card"} outline-none focus-visible:[box-shadow:var(--focus)]`}
    >
      {/* the vial: tinted light on the table → contact shadow → glass → liquid → refraction */}
      <div className="relative h-[212px] w-[72px] shrink-0">
        <div style={{ background: liquor(now.heat), opacity: 0.16 + i * 0.08 }} className="absolute -bottom-5 left-1/2 h-8 w-[132px] -translate-x-1/2 rounded-[50%] blur-[14px] transition-[background-color,opacity] duration-[var(--dur-slow)]" />
        <div className="absolute -bottom-1.5 left-1/2 h-2.5 w-[64px] -translate-x-1/2 rounded-[50%] bg-background opacity-70 blur-[4px]" />
        <div ref={vial} style={{ boxShadow: GLASS }} className="absolute inset-0 overflow-hidden rounded-b-[36px] rounded-t-[12px] [background:linear-gradient(90deg,color-mix(in_srgb,var(--foreground)_9%,transparent),transparent_38%,transparent_70%,color-mix(in_srgb,var(--foreground)_6%,transparent))]">
          <motion.div style={{ y, rotate: slosh }} className="absolute -left-1/2 top-0 h-[260px] w-[200%] origin-top">
            <div
              style={{ background: `linear-gradient(180deg, ${mix("--foreground", 22, liquor(now.heat))} 0 3px, ${liquor(now.heat)} 5px, ${mix("--background", 30, liquor(now.heat))} 100%)` }}
              className="h-full w-full"
            />
            {/* meniscus: the surface catches the light */}
            <span style={{ background: mix("--foreground", 30, liquor(now.heat)) }} className="absolute left-1/4 top-[-4px] h-[9px] w-1/2 rounded-[50%]" />
            <span className="absolute left-[46%] top-[120px] size-[5px] rounded-full [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_40%,transparent)]" />
            <span className="absolute left-[53%] top-[150px] size-[3px] rounded-full [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_35%,transparent)]" />
          </motion.div>
          {/* cylinder shading over glass and liquid */}
          <span className="pointer-events-none absolute inset-0 [background:linear-gradient(90deg,color-mix(in_srgb,var(--background)_34%,transparent),transparent_28%,transparent_66%,color-mix(in_srgb,var(--background)_40%,transparent))]" />
          {LEVELS.map((l, k) => (
            <span key={l.name} style={{ top: top(fill(k)) }} className={`absolute right-0 h-[2px] w-4 origin-right rounded-l-full bg-foreground transition-[transform,opacity] duration-[var(--dur-base)] ${k === i ? "opacity-80" : "scale-x-[0.6] opacity-30"}`} />
          ))}
          <span className="absolute bottom-7 left-[11px] top-5 w-[5px] rounded-full bg-foreground opacity-25 blur-[0.5px]" />
          <span className="absolute bottom-10 right-[9px] top-8 w-[2px] rounded-full bg-foreground opacity-15" />
        </div>
        {/* rolled lip of the tube */}
        <div className="absolute -left-[3px] -right-[3px] -top-[3px] h-[7px] rounded-full [box-shadow:inset_0_1px_0_color-mix(in_srgb,var(--foreground)_45%,transparent),inset_0_-1px_0_color-mix(in_srgb,var(--foreground)_12%,transparent),0_0_0_1px_color-mix(in_srgb,var(--foreground)_20%,transparent)]" />
      </div>

      {!core && <div aria-hidden className="w-[128px]">
        <span className="text-[13px] text-muted-foreground">Prioridade</span>
        <motion.div key={now.name} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}>
          <div style={{ color: i > 1 ? liquor(now.heat) : undefined }} className="mt-1 text-[34px] font-semibold leading-none tracking-[-0.04em] text-foreground">{now.name}</div>
          <div className="mt-2 text-[14px] text-muted-foreground">{now.note}</div>
        </motion.div>
      </div>}
    </div>
  );
}
