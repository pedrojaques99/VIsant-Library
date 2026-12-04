/*
 * CANHOTO v2: confirm attendance by tearing the stub off a ticket, now with a
 * tear you can see. As you drag, the stub peels from the top corner around the
 * one point still holding it, lifts off the paper with its shadow, and the torn
 * fibres run down the perforation as far as the tear has gone. Past the line it
 * comes off and falls away, the ticket keeps its ragged edge and takes an ink
 * stamp; short of it, the stub springs back into the perforation.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-04-canhoto-v2",
  date: "2026-12-04",
  title: "Canhoto v2",
  label: "STUB",
  hint: "drag the stub off to confirm · enter works too",
  hintTouch: "arraste o canhoto para o lado",
  formula: "p = clamp(Δx / w, 0, 1) · x = .3Δx · θ = 24p° · lift = 6p · fibre = p / .55 · p > .55 ? fall + stamp : back (k 420 c 32)",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "material", intensity: "subtle", response: "snap" },
  rationale: "revisão do canhoto (aprovado com pedido): mantém o estilo físico da original e as tags dela",
  revisionOf: "2026-11-08-canhoto",
  revisionNote: "\"Melhorar a animação de rasgando\" = o canhoto descola de cima pra baixo em volta do último ponto preso, sobe do papel com sombra e a fibra rasgada corre pelo picote até onde o rasgo chegou; \"feedback depois de rasgar\" = o canhoto cai, o ingresso fica com a borda rasgada e leva um carimbo de tinta; \"burilado\" = papel creme com fibra, faixa de cor e numeração, em vez da caixa cinza.",
  source: {
    title: "Chande Bootcamp 2026",
    url: "https://www.behance.net/gallery/257768777/Chande-Bootcamp-2026",
    studio: "Lumen Studio",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-11-08-chande-bootcamp-2026/ref-1.gif",
      "lab/.refs/2026-11-08-chande-bootcamp-2026/ref-2.png",
      "lab/.refs/2026-11-08-chande-bootcamp-2026/ref-3.png",
    ],
  },
  inspiration: "O evento mora em peças físicas que você guarda (ingresso, etiqueta, chaveiro), então a interface trata participar como pegar um objeto, não marcar um campo.",
  sketches: [
    "manter a caixa cinza e só suavizar a mola: perdeu porque o pedido era de rasgo e de retorno visível, não de curva de animação",
    "picotar furo a furo com toques: perdeu porque troca o gesto de arrastar que o dono aprovou",
  ],
  catalogo: {
    nome: "tear-ticket",
    titulo: "Ingresso de rasgar",
    descricao: "Confirmar presença rasgando o canhoto do ingresso: o rasgo corre pelo picote, o canhoto cai e o ingresso leva um carimbo.",
    tags: ["confirmar", "presença", "evento", "ingresso", "rasgar", "arrastar"],
    familia: "controles",
    quando: "Confirmar presença, check-in ou resgate de algo único, quando o gesto precisa pesar mais que um clique.",
    evite: "Ações frequentes ou em lista (use um botão) e confirmações que precisam de formulário.",
  },
};

const SNAP = { type: "spring", stiffness: 420, damping: 32 } as const;
const TEAR = 0.55;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const pa = (p: number, to: string) => `color-mix(in oklab, var(--paper) ${p}%, ${to})`;
const PAPER = `linear-gradient(170deg, ${pa(100, "white")}, ${pa(90, "black")})`;
const notch = (side: "left" | "right") =>
  `radial-gradient(circle 9px at ${side === "right" ? "100%" : "0"} 0, transparent 97%, black) top / 100% 51% no-repeat, radial-gradient(circle 9px at ${side === "right" ? "100%" : "0"} 100%, transparent 97%, black) bottom / 100% 51% no-repeat`;
// The torn fibre: a ragged white edge, drawn once, revealed top-down.
const FIBRE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='12'%3E%3Cpath d='M0 0h4l3 2-2 2 3 2-3 2 2 2-3 2H0z' fill='white'/%3E%3C/svg%3E") 0 0 / 8px 12px repeat-y`;

function Grain() {
  return <svg aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-40 mix-blend-multiply"><rect width="100%" height="100%" filter="url(#canhoto-grain)" /></svg>;
}

export default function CanhotoV2({ core = false }: { /** Só o núcleo: o ingresso e o canhoto, sem nome e data do evento nem o desfazer. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const stub = React.useRef<HTMLButtonElement>(null);
  const [torn, setTorn] = React.useState(false);
  const raw = useMotionValue(0);
  const x = useSpring(raw, { stiffness: 900, damping: 50 });
  const w = React.useRef(104);
  const p = useTransform(x, (v) => clamp(v / w.current, 0, 1));
  // the bottom corner holds while the top peels: little travel, a lot of turn, until it lets go
  const sx = useTransform(x, (v) => (v <= w.current ? v * 0.3 : w.current * 0.3 + (v - w.current) * 1.2));
  const rotate = useTransform(x, (v) => Math.min(v / w.current, 1) * 24 + Math.max(0, v / w.current - 1) * 30);
  const y = useTransform(x, (v) => (v > w.current * 1.05 ? (v - w.current * 1.05) * 1.4 : -p.get() * 6));
  const fibre = useTransform(p, (v) => clamp(v / TEAR, 0, 1));

  const fall = useTransform(x, (v) => (v > w.current * 1.2 ? 1 - (v - w.current * 1.2) / (w.current * 0.8) : 1));
  const cue = useTransform(p, [0, 0.3], [1, 0]);
  const drag = React.useRef<{ x: number; moved: boolean } | null>(null);

  const tear = () => {
    setTorn(true);
    navigator.vibrate?.([6, 30, 10]);
    if (reduce) (raw.jump(w.current * 2), x.jump(w.current * 2));
    else animate(raw, w.current * 2, { duration: 0.55, ease: [0.4, 0, 0.9, 0.6] });
  };
  const back = () => (reduce ? (raw.jump(0), x.jump(0)) : animate(raw, 0, SNAP));
  const refocus = React.useRef(false);
  const undo = () => {
    refocus.current = true;
    setTorn(false);
    back();
  };
  React.useEffect(() => {
    if (!torn && refocus.current) stub.current?.focus(); // undo hands focus back to the stub
    refocus.current = false;
  }, [torn]);
  React.useEffect(() => {
    if (!core || !torn) return; // the grid card has no undo button, so the stub comes back on its own
    const t = window.setTimeout(() => (setTorn(false), back()), 2200);
    return () => window.clearTimeout(t);
  }, [core, torn]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (torn) return;
    w.current = e.currentTarget.offsetWidth;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX - raw.get(), moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = clamp(e.clientX - d.x, 0, w.current * 1.1);
    if (dx > 4) d.moved = true;
    raw.set(dx);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moved) return;
    if (p.get() > TEAR) tear();
    else back();
  };

  return (
    <div className={`flex w-full flex-col justify-center gap-4 [--paper:oklch(0.95_0.03_85)] [--band:color-mix(in_oklab,var(--chart-1)_80%,black)] [--stamp:color-mix(in_oklab,var(--chart-3)_70%,black)] dark:[--band:color-mix(in_oklab,var(--chart-5)_85%,black)] dark:[--stamp:color-mix(in_oklab,var(--chart-1)_75%,black)] ${core ? "mx-auto h-full max-w-[340px] p-3" : "rounded-tile bg-casa-tile p-5"}`}>
      <svg aria-hidden className="absolute size-0">
        <filter id="canhoto-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves={3} seed={3} />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 -0.12" />
        </filter>
      </svg>
      <div className="relative flex h-40 select-none [filter:drop-shadow(0_10px_14px_color-mix(in_oklab,black_22%,transparent))]">
        {/* The ticket: what you are confirming, and the stamp it gets. */}
        <div style={{ mask: notch("right"), WebkitMask: notch("right"), background: PAPER }} className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-l-[10px] py-4 pl-6 pr-4">
          <Grain />
          <span aria-hidden className="absolute inset-y-0 left-0 w-2.5 bg-[var(--band)]" />
          <motion.span aria-hidden style={{ scaleY: fibre, background: FIBRE }} className="absolute inset-y-0 right-0 w-[5px] origin-top opacity-90 [filter:drop-shadow(-1px_0_0_color-mix(in_oklab,black_16%,transparent))]" />
          {!core && (
            <div className="relative flex flex-col gap-1.5">
              <span className="text-[17px] font-semibold leading-tight tracking-[-0.01em]" style={{ color: pa(12, "black") }}>Encontro de design</span>
              <span className="font-casa-mono text-[12px] uppercase tracking-[0.06em]" style={{ color: pa(40, "black") }}>sáb 14 nov · 19h</span>
            </div>
          )}
          <div className="relative flex items-baseline gap-1.5">
            <span className="text-[2.75rem] font-semibold leading-none tracking-[-0.04em] tabular-nums" style={{ color: pa(10, "black") }}>03</span>
            <span className="text-[13px]" style={{ color: pa(40, "black") }}>mesa</span>
          </div>
          <motion.div
            aria-hidden
            initial={false}
            animate={torn ? { opacity: 0.9, scale: 1, rotate: -9 } : { opacity: 0, scale: reduce ? 1 : 1.6, rotate: -4 }}
            transition={reduce ? { duration: 0 } : torn ? { type: "spring", stiffness: 700, damping: 26, delay: 0.18 } : { duration: 0.15 }}
            className={`absolute right-5 rounded-[4px] border-2 border-[var(--stamp)] px-2 py-1 font-casa-mono text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--stamp)] mix-blend-multiply top-1/2 -mt-4`}
          >
            confirmado
          </motion.div>
        </div>
        {/* The perforation the stub tears along. */}
        <div aria-hidden className="w-px [background:repeating-linear-gradient(180deg,var(--paper)_0_3px,transparent_3px_7px)]" />
        <motion.button
          ref={stub}
          type="button"
          data-lab-target
          disabled={torn}
          aria-label="Confirmar presença: arraste o canhoto ou pressione Enter"
          onClick={(e) => e.detail === 0 && tear()}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          style={{ x: sx, y, rotate, opacity: fall, originX: 0, originY: 1, mask: notch("left"), WebkitMask: notch("left"), background: PAPER }}
          className="relative flex w-[104px] cursor-grab touch-none flex-col items-center justify-between overflow-hidden rounded-r-[10px] py-4 outline-none focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing disabled:cursor-default"
        >
          <Grain />
          <span className="relative font-casa-mono text-[12px] uppercase tracking-[0.1em]" style={{ color: pa(40, "black") }}>entrada</span>
          <span className="relative text-[20px] font-semibold tabular-nums" style={{ color: pa(12, "black") }}>0128</span>
          <motion.span style={{ opacity: cue }} className="relative font-casa-mono text-[12px] uppercase tracking-[0.1em] text-[var(--band)]">
            rasgue →
          </motion.span>
        </motion.button>
      </div>
      {!core && (
        <div className="flex h-6 items-center justify-between">
          <span aria-live="polite" className="text-[14px] text-casa-fg-2">{torn ? "Presença confirmada" : "Rasgue o canhoto pra confirmar"}</span>
          {torn && (
            <button type="button" onClick={undo} className="text-[14px] text-casa-fg underline underline-offset-4 outline-none focus-visible:[box-shadow:var(--focus)]">
              desfazer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
