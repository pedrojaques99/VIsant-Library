/*
 * POENTE: when the screen goes dark, set by pulling the sun down the sky. The
 * sky panel is a native scroller: every 30 minutes is a snap, the flat disc
 * sinks to the horizon at sunset, the warm wash drains out and the blue of the
 * night comes up, so the hour you pick already looks like the light it means.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-11-poente",
  date: "2026-12-11",
  title: "Poente",
  label: "POENTE",
  hint: "scroll to set the hour",
  hintTouch: "puxe o sol pra baixo",
  formula: "p = (max − scrollTop) / 28 · y☉ = lerp(p: 0→.3H, 5→H, 7→H+D) · α_noite = (p − 5)/7",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "light", intensity: "subtle", response: "snap" },
  rationale: "aposta: scroll 4/5, subtle 14/22, snap 11/17 · exploração: light 3/4 · dia ímpar: interface plana, o sol é um disco chapado e a luz é só cor, sem objeto",
  catalogo: {
    nome: "sunset-schedule",
    titulo: "Modo escuro ao pôr do sol",
    descricao: "Escolher a hora em que a tela escurece puxando o sol pra baixo do horizonte: cada meia hora trava, e o céu já mostra a luz daquela hora.",
    tags: ["modo escuro", "agendamento", "horário", "tema", "pôr do sol", "rolagem"],
    familia: "controles",
    quando: "Agendar algo que depende da luz do dia: modo escuro, luz noturna, não perturbe, envio fora do expediente.",
    evite: "Horários sem relação com dia e noite (use um seletor de hora comum) ou que pedem precisão de minuto.",
  },
};

const STEP = 28; // px of scroll per 30 minutes
const N = 13; // 16:00 … 22:00
const SET = 5; // sunset today: 18:30
const hhmm = (i: number) => `${16 + Math.floor(i / 2)}:${i % 2 ? "30" : "00"}`;
const gap = (i: number) => {
  const d = Math.abs(i - SET) * 30;
  const t = d < 60 ? `${d} min` : `${Math.floor(d / 60)}h${d % 60 ? "30" : ""}`;
  return i === SET ? "no pôr do sol" : `${t} ${i < SET ? "antes" : "depois"} do pôr do sol`;
};

export default function Experiment({ core = false }: { /** Só o núcleo: o céu e o sol, sem hora nem legenda. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const H = core ? 170 : 130; // sky height; the horizon is its bottom edge
  const G = core ? 64 : 80; // ground under the horizon
  const D = core ? 64 : 52; // sun diameter
  const box = React.useRef<HTMLDivElement>(null);
  const grab = React.useRef<{ y: number; top: number } | null>(null); // the mouse pulls the sun; a finger uses the native scroll
  const [at, setAt] = React.useState(SET);
  const p = useMotionValue(SET);
  const max = (N - 1) * STEP;

  // the sun's top edge, then the light that follows it
  const sunY = useTransform(p, [0, SET, SET + 2, N - 1], [H * 0.3 - D / 2, H - D / 2, H + 2, H + 2]);
  const warm = useTransform(p, [0, SET, SET + 3, N - 1], [0.55, 1, 0.35, 0]);
  const glow = useTransform(p, [0, SET - 1, SET + 1, N - 1], [0.2, 0.9, 0.7, 0]);
  const night = useTransform(p, [SET, N - 1], [0, 1]);
  const b0 = useTransform(p, [0, SET, SET + 2], [1, 0.8, 0]);
  const b1 = useTransform(p, [0, SET, SET + 2.4], [0.82, 0.64, 0]);
  const b2 = useTransform(p, [0, SET, SET + 2.8], [0.64, 0.48, 0]);
  const b3 = useTransform(p, [0, SET, SET + 3.2], [0.46, 0.32, 0]);

  React.useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = max - SET * STEP; // born at sunset, the disc half under
  }, [max]);

  const go = (i: number) => box.current?.scrollTo({ top: max - Math.max(0, Math.min(N - 1, i)) * STEP, behavior: reduce ? "auto" : "smooth" });

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center [--sol:var(--chart-5)] [--noite:var(--chart-3)] [--estrela:var(--casa-bg)] dark:[--sol:var(--chart-3)] dark:[--noite:var(--chart-1)] dark:[--estrela:var(--casa-fg)] ${core ? "px-4" : "gap-3 rounded-tile bg-casa-tile px-4"}`}>
      {!core && (
        <div className="flex w-full max-w-[300px] items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-casa-fg">Modo escuro</span>
          <span aria-live="polite" className="text-[13px] text-casa-fg-2">{gap(at)}</span>
        </div>
      )}
      <div className="relative isolate w-full max-w-[300px] shrink-0 overflow-hidden rounded-[22px] bg-casa-bg" style={{ height: H + G }}>
        {/* sky: warm wash that drains, the glow on the horizon, the flat disc */}
        <div aria-hidden className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: H }}>
          <motion.div style={{ opacity: warm }} className="absolute inset-0 [background:linear-gradient(180deg,transparent_10%,color-mix(in_oklab,var(--sol)_34%,transparent))]" />
          <motion.div style={{ opacity: glow }} className="absolute inset-x-0 bottom-0 h-1/2 [background:radial-gradient(60%_100%_at_50%_100%,color-mix(in_oklab,var(--sol)_55%,transparent),transparent_75%)]" />
          <motion.div style={{ y: sunY, width: D, height: D, left: `calc(50% - ${D / 2}px)` }} className="absolute top-0 rounded-full bg-[var(--sol)]" />
        </div>
        {/* the night comes down from the top of the sky, with three stars */}
        <motion.div aria-hidden style={{ opacity: night }} className="pointer-events-none absolute inset-0 [background:linear-gradient(180deg,color-mix(in_oklab,var(--noite)_92%,transparent),color-mix(in_oklab,var(--noite)_45%,transparent)_55%,transparent_80%)]">
          {[[22, 18], [64, 30], [80, 12]].map(([x, y]) => (
            <span key={x} style={{ left: `${x}%`, top: `${y}%` }} className="absolute size-[3px] rounded-full bg-[var(--estrela)]" />
          ))}
        </motion.div>
        {/* horizon and the reflection: four flat bars that shorten as the sun goes */}
        <div className="absolute inset-x-0 bottom-0 border-t border-casa-line" style={{ height: G }}>
          <div aria-hidden className="absolute inset-x-0 top-3 flex flex-col items-center gap-[6px]">
            {[b0, b1, b2, b3].map((s, k) => (
              <motion.span key={k} style={{ scaleX: s, opacity: s, width: D * 1.7 - k * 16 }} className="block h-[3px] rounded-full bg-[var(--sol)]" />
            ))}
          </div>
          {!core && (
            <span className="absolute bottom-3 left-4 text-[40px] font-semibold tabular-nums leading-none tracking-[-0.04em] text-casa-fg">{hhmm(at)}</span>
          )}
        </div>
        {/* the native scroller on top is the only thing the finger touches */}
        <div
          ref={box}
          data-lab-target=""
          role="slider"
          tabIndex={0}
          aria-label="Escurecer a tela a partir de"
          aria-valuemin={0}
          aria-valuemax={N - 1}
          aria-valuenow={at}
          aria-valuetext={`${hhmm(at)}, ${gap(at)}`}
          onScroll={(e) => {
            const v = Math.max(0, Math.min(N - 1, (max - e.currentTarget.scrollTop) / STEP));
            p.set(v);
            const i = Math.round(v);
            if (i !== at) {
              setAt(i);
              navigator.vibrate?.(4);
            }
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = { y: e.clientY, top: e.currentTarget.scrollTop };
          }}
          onPointerMove={(e) => grab.current && (e.currentTarget.scrollTop = grab.current.top + grab.current.y - e.clientY)}
          onPointerUp={() => (grab.current = null)}
          onPointerCancel={() => (grab.current = null)}
          style={{ touchAction: "pan-y" }}
          onKeyDown={(e) => {
            const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            go(at + d);
          }}
          className="absolute inset-0 z-10 cursor-ns-resize touch-pan-y snap-y snap-mandatory overflow-y-scroll outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
        >
          <div className="relative" style={{ height: H + G + max }}>
            {Array.from({ length: N }, (_, i) => (
              <span key={i} aria-hidden style={{ top: i * STEP }} className="absolute left-0 h-px w-full snap-start" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
