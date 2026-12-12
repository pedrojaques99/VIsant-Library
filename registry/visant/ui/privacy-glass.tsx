"use client";

/*
 * VIDRO: hide or show a balance by sliding a slab of frosted glass. Closed, the
 * numbers sit under the frost, readable as shape and colour, never as digits.
 * Drag the slab aside (or tap it) and it glides to a stop at the edge of the
 * tray, its thick edge catching the light; slide it back and the money goes
 * quiet again. The privacy toggle of every bank app, as a thing you hold.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

const m = (a: number, x: string, y: string) => `color-mix(in oklab, ${x} ${a}%, ${y})`;
const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const FROST = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23f)'/%3E%3C/svg%3E")`;
// the haze under the glass: two soft blooms, blue and teal, picked per theme on the root
const HAZE = `radial-gradient(60% 80% at 22% 30%, ${m(55, "var(--haze-a)", "transparent")}, transparent 70%), radial-gradient(70% 90% at 85% 85%, ${m(45, "var(--haze-b)", "transparent")}, transparent 72%), linear-gradient(160deg, ${m(80, "var(--card)", "white")}, var(--card))`;
const ROWS = [
  ["Mercado", "− 184,90"],
  ["Salário", "+ 8.200,00"],
];

export function PrivacyGlass({ core = false }: { /** Só o núcleo: a bandeja, o número e o vidro, sem título nem extrato. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const tray = React.useRef<HTMLDivElement>(null);
  const [w, setW] = React.useState(296);
  const [open, setOpen] = React.useState(false);
  const x = useMotionValue(0);
  const drag = React.useRef<{ x: number; from: number; t: number; v: number; moved: boolean } | null>(null);
  const OPEN = w - 30;

  React.useLayoutEffect(() => {
    const el = tray.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const glint = useTransform(x, (v) => -0.3 * v);
  const lift = useTransform(x, [0, 24, OPEN], [0, -2, 0]);

  const settle = (next: boolean) => {
    setOpen(next);
    const to = next ? OPEN : 0;
    if (reduce) x.jump(to);
    else animate(x, to, SPRING);
    navigator.vibrate?.(8);
  };
  React.useEffect(() => {
    if (!drag.current) x.jump(open ? OPEN : 0); // keep the slab parked when the tray resizes
  }, [OPEN]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`flex h-full w-full flex-col justify-center [--haze-a:var(--chart-3)] [--haze-b:var(--chart-2)] dark:[--haze-a:var(--chart-1)] dark:[--haze-b:var(--chart-2)] ${core ? "items-center px-4" : "gap-4 rounded-[var(--r-surface)] bg-card p-5"}`}>
      {!core && (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-foreground">Saldo disponível</span>
          <span className="font-mono text-[12px] uppercase tracking-[0.16em] text-muted-foreground">{open ? "visível" : "oculto"}</span>
        </div>
      )}
      <div
        ref={tray}
        className={`relative isolate w-full overflow-hidden rounded-[22px] ${core ? "max-w-[320px]" : ""} [box-shadow:inset_0_2px_5px_color-mix(in_oklab,black_16%,transparent),inset_0_-1px_0_color-mix(in_oklab,white_60%,transparent),0_1px_0_color-mix(in_oklab,white_50%,transparent)]`}
        style={{ background: HAZE, height: core ? 150 : 186 }}
      >
        {/* what the glass protects */}
        <div aria-hidden={!open} className="absolute inset-0 flex flex-col justify-center pl-7 pr-12">
          <p className="flex items-start text-foreground">
            <span className="mr-1.5 mt-[8px] text-[16px] font-medium text-muted-foreground">R$</span>
            <span className="text-[50px] font-light leading-none tracking-[-0.05em] tabular-nums">12.480</span>
            <span className="mt-[6px] text-[20px] font-light tabular-nums text-muted-foreground">,00</span>
          </p>
          {!core && (
            <ul className="mt-4 space-y-1.5 text-[13px] tabular-nums">
              {ROWS.map(([a, b]) => (
                <li key={a} className="flex justify-between text-muted-foreground">
                  <span>{a}</span>
                  <span className="text-foreground">{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* the slab: frosted face, a bright chamfer on its leading edge, a glint that slides against the move, a soft drop shadow */}
        <motion.div
          data-lab-target=""
          role="switch"
          tabIndex={0}
          aria-checked={open}
          aria-label="Mostrar saldo"
          style={{ x, y: lift }}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") { e.preventDefault(); settle(!open); }
            if (e.key === "ArrowRight") { e.preventDefault(); settle(true); }
            if (e.key === "ArrowLeft") { e.preventDefault(); settle(false); }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            x.stop();
            drag.current = { x: e.clientX, from: x.get(), t: performance.now(), v: 0, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            if (Math.abs(dx) > 4) d.moved = true;
            const raw = d.from + dx;
            const now = performance.now();
            const next = raw < 0 ? raw * 0.25 : raw > OPEN ? OPEN + (raw - OPEN) * 0.25 : raw; // rubber past the stops
            d.v = ((next - x.get()) / Math.max(1, now - d.t)) * 1000;
            d.t = now;
            x.set(clamp(next, -12, OPEN + 12));
          }}
          onPointerUp={() => {
            const d = drag.current;
            drag.current = null;
            if (!d) return;
            settle(d.moved ? x.get() + 0.2 * d.v > OPEN / 2 : !open);
          }}
          onPointerCancel={() => { drag.current = null; settle(x.get() > OPEN / 2); }}
          className="absolute inset-0 cursor-grab touch-none select-none rounded-[22px] outline-none [backdrop-filter:blur(6px)_saturate(1.6)] [-webkit-backdrop-filter:blur(6px)_saturate(1.6)] focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing"
        >
          <div
            aria-hidden
            className="absolute inset-0 rounded-[22px] [box-shadow:inset_1px_1px_0_color-mix(in_oklab,white_80%,transparent),inset_0_-1px_0_color-mix(in_oklab,black_10%,transparent),inset_6px_0_10px_-6px_color-mix(in_oklab,white_70%,transparent),-10px_0_24px_-12px_color-mix(in_oklab,black_35%,transparent)]"
            style={{ background: `linear-gradient(135deg, ${m(34, "white", "transparent")}, ${m(10, "white", "transparent")} 55%, ${m(22, "white", "transparent")})` }}
          />
          <span aria-hidden className="absolute inset-0 rounded-[22px] opacity-[0.16] mix-blend-overlay" style={{ backgroundImage: FROST }} />
          <motion.span
            aria-hidden
            style={{ x: glint, background: `linear-gradient(100deg, transparent 30%, ${m(38, "white", "transparent")} 46%, transparent 60%)` }}
            className="absolute inset-y-0 left-0 w-[160%] rounded-[22px]"
          />
          {/* the grip: a short engraved groove near the leading edge, the only hint the slab moves */}
          <span aria-hidden className="absolute left-[11px] top-1/2 h-10 w-[5px] -translate-y-1/2 rounded-full bg-[color-mix(in_oklab,black_12%,transparent)] [box-shadow:inset_0_1px_1px_color-mix(in_oklab,black_22%,transparent),1px_0_0_color-mix(in_oklab,white_70%,transparent)]" />
        </motion.div>
      </div>
    </div>
  );
}
