/*
 * TOGGLE v2: the production switch, rebuilt with no lines at all. One soft
 * plate, one oval well pressed into it, one lever with a round cap. Push the
 * lever past centre and it falls to the other side on a gentle spring; its
 * shadow slides the other way and a small light wakes up when it is live.
 */
import * as React from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-10-toggle-v2",
  date: "2026-12-10",
  title: "Toggle v2",
  label: "TOGGLE",
  hint: "drag the lever across · tap works too",
  hintTouch: "arraste a alavanca pro lado",
  formula: "θ = 28°·u · u = lin + 0.18·sin(π·lin) · snap sign(u) (k 380 c 30) · shadow x = −16u · light α = 0 → 1",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "mechanical", intensity: "medium", response: "snap" },
  rationale: "revisão do toggle (aprovado com pedido): mantém o estilo físico da original e as tags dela",
  revisionOf: "2026-11-09-toggle",
  revisionNote: "\"Mais minimal, suave, tem muita linha, meio tosco\" = sai todo contorno (parafusos, porca sextavada, trilho, anéis serrilhados, traço em volta de tudo) e a chave vira três volumes só de luz e sombra (placa, poço oval, alavanca com ponta redonda) feitos em camadas e não em SVG riscado, com uma mola mais macia e uma luz que acende devagar no lugar do brilho seco.",
  catalogo: {
    nome: "soft-lever",
    titulo: "Alavanca macia",
    descricao: "Chave liga/desliga de alavanca, sem contornos: o cabo passa do centro e cai pro outro lado numa mola macia, e uma luz pequena acende quando está ligado.",
    tags: ["chave", "liga", "desliga", "produção", "alavanca", "interruptor"],
    familia: "controles",
    quando: "Um estado com peso que merece um gesto (publicar, modo manutenção, produção ligada), um por tela.",
    evite: "Listas de preferências com muitas chaves (use o switch comum) e estados que mudam sem intenção.",
  },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const m = (a: number, x: string, y: string) => `color-mix(in oklab, ${x} ${a}%, ${y})`;
const PLATE = `linear-gradient(170deg, ${m(70, "var(--casa-tile)", "white")}, var(--casa-tile) 60%, ${m(92, "var(--casa-tile)", "black")})`;
const STEM = `linear-gradient(90deg, ${m(55, "var(--casa-fg-2)", "black")}, ${m(55, "var(--casa-fg-2)", "white")} 42%, ${m(70, "var(--casa-fg-2)", "black")})`;
const LIVE = "var(--chart-2)";

export default function ToggleV2({ core = false }: { /** Só o núcleo: placa, poço e alavanca, sem as palavras nem o estado. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [live, setLive] = React.useState(false);
  const raw = useMotionValue(-1); // born off: −1 is "safe", +1 is "live"
  const sprung = useSpring(raw, { stiffness: 380, damping: 30 });
  const u = reduce ? raw : sprung;
  const drag = React.useRef<{ x: number; from: number; moved: boolean } | null>(null);
  useMotionValueEvent(raw, "change", (v) => setLive(v >= 0));

  const rotate = useTransform(u, (v) => v * 28);
  const shadowX = useTransform(u, (v) => -16 * v);
  const shadowS = useTransform(u, (v) => 0.8 + 0.25 * Math.abs(v));
  const capLight = useTransform(u, (v) => `radial-gradient(circle at ${38 - v * 8}% 30%, ${m(92, "white", "var(--casa-tile)")} 0 14%, ${m(40, "var(--casa-fg-2)", "white")} 48%, ${m(60, "var(--casa-fg-2)", "black")} 100%)`);
  const glow = useTransform(u, [-0.1, 0.6], [0, 1]);

  const snapTo = (n: 1 | -1) => {
    if (reduce) raw.jump(n);
    else raw.set(n);
    navigator.vibrate?.(10);
  };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center ${core ? "" : "gap-4 rounded-tile bg-casa-tile p-5"}`}>
      {!core && (
        <div className="flex w-full items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-casa-fg">Produção</span>
          <span className={`font-casa-mono text-[12px] uppercase tracking-[0.16em] transition-colors duration-[var(--dur-base)] ${live ? "text-casa-fg" : "text-casa-fg-2"}`}>{live ? "no ar" : "pausada"}</span>
        </div>
      )}
      <div
        data-lab-target=""
        role="switch"
        tabIndex={0}
        aria-checked={live}
        aria-label="Produção no ar"
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") { e.preventDefault(); snapTo(live ? -1 : 1); }
          if (e.key === "ArrowRight") { e.preventDefault(); snapTo(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); snapTo(-1); }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, from: raw.get(), moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 3) d.moved = true;
          const lin = clamp(d.from + dx / 56, -1, 1);
          const v = clamp(lin + 0.18 * Math.sin(lin * Math.PI), -1, 1); // over-centre: it wants to fall to a side
          if (reduce) raw.jump(v);
          else raw.set(v);
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          if (d) snapTo(!d.moved ? (live ? -1 : 1) : raw.get() >= 0 ? 1 : -1);
        }}
        onPointerCancel={() => { drag.current = null; snapTo(raw.get() >= 0 ? 1 : -1); }}
        className="relative h-[176px] w-[220px] [--rim:color-mix(in_oklab,white_70%,transparent)] dark:[--rim:color-mix(in_oklab,white_12%,transparent)] cursor-grab touch-none select-none rounded-[32px] outline-none focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing"
      >
        {/* the plate: one soft volume, lit from above, two shadows under it, no outline */}
        <div
          aria-hidden
          className="absolute inset-0 rounded-[32px] [box-shadow:inset_0_1px_0_var(--rim),inset_0_-2px_4px_color-mix(in_oklab,black_6%,transparent),0_1px_2px_color-mix(in_oklab,black_14%,transparent),0_18px_34px_-16px_color-mix(in_oklab,black_32%,transparent)]"
          style={{ background: PLATE }}
        />
        {/* the light: a dot that wakes up slowly, with its own soft halo */}
        <span aria-hidden className="absolute left-1/2 top-[26px] size-[8px] -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--casa-fg-2)_30%,var(--casa-tile))] [box-shadow:inset_0_1px_1px_color-mix(in_oklab,black_20%,transparent)]" />
        <motion.span
          aria-hidden
          style={{ opacity: glow, background: LIVE, boxShadow: `0 0 12px 2px ${m(60, LIVE, "transparent")}` }}
          className="absolute left-1/2 top-[26px] -ml-[4px] size-[8px] rounded-full"
        />
        {/* the well: an oval pressed into the plate */}
        <div aria-hidden className="absolute left-1/2 top-[112px] h-[40px] w-[112px] -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--casa-tile)_88%,black)] [box-shadow:inset_0_3px_6px_color-mix(in_oklab,black_22%,transparent),inset_0_-1px_0_var(--rim),0_1px_0_var(--rim)]" />
        {/* the lever's shadow, thrown away from where it leans */}
        <motion.span
          aria-hidden
          style={{ x: shadowX, scaleX: shadowS }}
          className="absolute left-1/2 top-[124px] -ml-[30px] h-[16px] w-[60px] rounded-full bg-[color-mix(in_oklab,black_26%,transparent)] blur-[6px]"
        />
        {/* the lever: a tapered stem and a round cap, turning about the centre of the well */}
        <motion.div aria-hidden style={{ rotate, originY: 1 }} className="absolute left-1/2 top-[52px] -ml-[17px] h-[80px] w-[34px]">
          <span className="absolute bottom-0 left-1/2 h-[64px] w-[11px] -translate-x-1/2 rounded-full [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)]" style={{ background: STEM }} />
          <motion.span
            className="absolute left-0 top-0 size-[34px] rounded-full [box-shadow:inset_0_-3px_5px_color-mix(in_oklab,black_22%,transparent),0_4px_8px_-2px_color-mix(in_oklab,black_32%,transparent)]"
            style={{ background: capLight }}
          />
        </motion.div>
        <div aria-hidden className="absolute left-1/2 top-[122px] size-[18px] -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,var(--casa-fg-2)_60%,black)] [box-shadow:inset_0_1px_1px_color-mix(in_oklab,white_30%,transparent)]" />
      </div>
      {!core && (
        <p aria-live="polite" className="w-full text-[13px] leading-snug text-casa-fg-2">
          {live ? "O site está no ar. Puxe de volta pra pausar." : "Pausado. Visitantes veem a página de manutenção."}
        </p>
      )}
    </div>
  );
}
