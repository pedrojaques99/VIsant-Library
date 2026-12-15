/*
 * HALO: set your presence by scrolling the light around your own avatar. Each
 * status is a different amount of light, not a coloured dot in a corner:
 * Disponível glows wide and breathes outwards, Em reunião holds a steady ring,
 * Ausente dims to a faint one, Não perturbe closes into a hard red line and
 * Invisível turns the light off. A native scroller drives it; every 56px snaps.
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useInView } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-15-halo",
  date: "2026-12-15",
  title: "Halo",
  label: "HALO",
  hint: "scroll to set your status",
  hintTouch: "deslize pra trocar o status",
  formula: "i = round(scrollTop / 56) · glow = [1, .62, .3, 0, 0]ᵢ · pulse: scale 1 → 1.4, 2.4s",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "light", intensity: "subtle", response: "snap" },
  rationale: "aposta: scroll 8/10, subtle 23/36, snap 21/30 · exploração: light 5/7 · dia ímpar: interface plana, a luz é um halo chapado em volta do avatar, sem objeto",
  catalogo: {
    nome: "presence-halo",
    titulo: "Status de presença",
    descricao: "Trocar o próprio status rolando sobre o avatar: cada status é uma quantidade de luz em volta da foto, do halo aberto e pulsando ao anel vermelho fechado e à luz apagada.",
    tags: ["status", "presença", "avatar", "disponibilidade", "notificações", "rolagem"],
    familia: "controles",
    quando: "Menu do perfil em app de chat, time ou atendimento, onde a pessoa troca a própria disponibilidade várias vezes por dia.",
    evite: "Status personalizado com texto livre e emoji, que pede um campo, ou listas de presença de várias pessoas.",
  },
};

const S = [
  { name: "Disponível", say: "Notificações chegam na hora", c: "var(--chart-2)", glow: 1 },
  { name: "Em reunião", say: "Só menções diretas até 15h", c: "var(--chart-1)", glow: 0.62 },
  { name: "Ausente", say: "Volto já, respondo em seguida", c: "var(--chart-3)", glow: 0.3 },
  { name: "Não perturbe", say: "Tudo em silêncio até amanhã", c: "var(--destructive)", glow: 0 },
  { name: "Invisível", say: "Online, mas ninguém vê", c: "var(--casa-fg-3)", glow: 0 },
];
const N = S.length;
const STEP = 56;
const ease = [0.22, 1, 0.36, 1] as const;

function Avatar({ i, big }: { i: number; big: boolean }) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const live = useInView(ref) && !reduce;
  const s = S[i];
  const t = reduce ? { duration: 0 } : { duration: 0.45, ease };
  const size = big ? 120 : 96;
  return (
    <div ref={ref} aria-hidden className="relative grid shrink-0 place-items-center" style={{ width: size * 1.6, height: size * 1.6, ["--c" as string]: s.c }}>
      {/* the light itself: a flat disc of colour that only fades and scales */}
      <motion.span className="absolute rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--c)_45%,transparent),transparent)]" style={{ width: size * 1.6, height: size * 1.6 }} animate={{ opacity: s.glow, scale: 0.7 + s.glow * 0.3 }} transition={t} />
      {/* breathing rings, only while Disponível and on screen */}
      {[0, 1].map((k) => (
        <motion.span
          key={k}
          className="absolute rounded-full border-2 border-[var(--c)]"
          style={{ width: size + 14, height: size + 14 }}
          initial={{ scale: 1, opacity: 0 }}
          animate={live && i === 0 ? { scale: [1, 1.38], opacity: [0.6, 0] } : { scale: 1, opacity: 0 }}
          transition={live && i === 0 ? { duration: 2.4, repeat: Infinity, delay: k * 1.2, ease: "easeOut" } : t}
        />
      ))}
      {/* the ring: open when available, tight and hard for Não perturbe, dashed when invisible */}
      <motion.span
        className={`absolute rounded-full border-[var(--c)] transition-colors duration-[var(--dur-base)] ${i === 3 ? "border-[5px]" : i === 4 ? "border-2 border-dashed" : "border-[3px]"}`}
        style={{ width: size + 14, height: size + 14 }}
        animate={{ scale: i === 3 ? 0.94 : 1, opacity: i === 2 ? 0.6 : 1 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 22 }}
      />
      <motion.span
        className="relative grid place-items-center rounded-full bg-casa-fg font-semibold tracking-[-0.04em] text-casa-bg"
        style={{ width: size, height: size, fontSize: size * 0.34 }}
        animate={{ opacity: i === 4 ? 0.4 : 1 }}
        transition={t}
      >
        AL
      </motion.span>
    </div>
  );
}

export default function Experiment({ core = false }: { /** Só o núcleo: o avatar e a luz, sem o nome do status. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const grab = React.useRef<{ y: number; top: number } | null>(null); // the mouse drags; a finger scrolls natively
  const dragged = React.useRef(false);
  const [at, setAt] = React.useState(0);
  const max = (N - 1) * STEP;
  const s = S[at];
  const go = (i: number) => box.current?.scrollTo({ top: ((i + N) % N) * STEP, behavior: reduce ? "auto" : "smooth" });

  return (
    <div className={`relative flex h-full w-full items-center justify-center ${core ? "" : "flex-col gap-1 rounded-tile bg-casa-tile px-6 py-6"}`}>
      <Avatar i={at} big={core} />
      {!core && (
        <div className="relative h-[88px] w-full text-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={at}
              aria-hidden
              className="absolute inset-x-0 top-1/2 -translate-y-1/2"
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -14, transition: { duration: 0.14 } }}
              transition={{ duration: 0.32, ease }}
            >
              <p className="m-0 text-[clamp(28px,8vw,38px)] font-semibold leading-[1] tracking-[-0.04em] text-casa-fg">{s.name}</p>
              <p className="m-0 mt-2 text-[14px] text-casa-fg-2">{s.say}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
      {/* the native scroller on top is what the finger and the wheel move */}
      <div
        ref={box}
        data-lab-target=""
        role="slider"
        tabIndex={0}
        aria-label="Seu status"
        aria-valuemin={0}
        aria-valuemax={N - 1}
        aria-valuenow={at}
        aria-valuetext={`${s.name}: ${s.say}`}
        onScroll={(e) => {
          const i = Math.max(0, Math.min(N - 1, Math.round(e.currentTarget.scrollTop / STEP)));
          if (i !== at) {
            setAt(i);
            navigator.vibrate?.(4);
          }
        }}
        onPointerDown={(e) => {
          dragged.current = false;
          if (e.pointerType !== "mouse") return;
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = { y: e.clientY, top: e.currentTarget.scrollTop };
        }}
        onPointerMove={(e) => {
          const g = grab.current;
          if (!g) return;
          if (Math.abs(e.clientY - g.y) > 4) dragged.current = true;
          if (dragged.current) e.currentTarget.scrollTop = g.top + g.y - e.clientY;
        }}
        onPointerUp={(e) => {
          grab.current = null;
          if (dragged.current) go(Math.round(e.currentTarget.scrollTop / STEP)); // land on a status
        }}
        onPointerCancel={() => (grab.current = null)}
        onClick={() => !dragged.current && go(at + 1)}
        onKeyDown={(e) => {
          const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          go(Math.max(0, Math.min(N - 1, at + d)));
        }}
        style={{ touchAction: "pan-y" }}
        className="absolute inset-0 z-10 cursor-ns-resize touch-pan-y snap-y snap-mandatory overflow-y-scroll rounded-tile outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
      >
        <div className="relative" style={{ height: `calc(100% + ${max}px)` }}>
          {S.map((x, i) => (
            <span key={x.name} aria-hidden style={{ top: i * STEP }} className="absolute left-0 h-px w-full snap-start" />
          ))}
        </div>
      </div>
    </div>
  );
}
