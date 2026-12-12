/*
 * LEQUE v2: the printer's swatch fan, now a thing you open, take from and close.
 * Pull the closed deck sideways (or tap the rivet) and the strips spread; grab one
 * by any point, slide it out and drop it on the calendar event, which fills with
 * that color from where it landed. The strip then goes back to the deck.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useInView } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-12-leque-v2",
  date: "2026-12-12",
  title: "Leque v2",
  label: "LEQUE",
  hint: "drop a strip on the event",
  hintTouch: "solte uma cor no evento",
  formula: "θₖ = (k − 2)·(1.4° + 20.6°·a) · fora: x = dedo − R(θ·(1 − .8s))·g · a: k 150 c 13 · s: k 210 c 20",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "material", intensity: "medium", response: "spring" },
  rationale: "revisão de 2026-11-30-leque a pedido do dono; mantém o leque de amostras de papel com rebite, troca o passar-por-cima por abrir, tirar, soltar e fechar.",
  revisionOf: "2026-11-30-leque",
  revisionNote: "\"Precisa de movimento, abrir e fechar o leque, click and drop\" = o maço abre com mola (puxando ou tocando no rebite, que também fecha), cada tira sai do leque presa ao ponto em que foi pega e é solta em cima do evento, que se pinta a partir de onde ela caiu; sai a listra lateral do evento.",
  catalogo: {
    nome: "swatch-fan-drop",
    titulo: "Leque de cores que abre e fecha",
    descricao: "Um maço de amostras que abre em leque: a pessoa puxa uma tira, solta em cima do evento e ele se pinta daquela cor; o rebite fecha o leque.",
    tags: ["cor", "seletor", "agenda", "etiqueta", "arrastar", "soltar", "leque"], familia: "controles",
    quando: "Pintar eventos, etiquetas ou projetos com até seis cores, quando a cor tem um destino visível na tela.",
    evite: "Escolha livre de cor (use um color picker) ou telas sem espaço pra ver o destino junto do leque.",
  },
};

const INK = ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"];
const SPRING = { type: "spring", stiffness: 210, damping: 20 } as const;
const PAPER = "linear-gradient(180deg, oklch(0.97 0.006 85), oklch(0.91 0.012 80))";
const rot = (x: number, y: number, deg: number) => {
  const r = (deg * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
};
type Grip = { p: number[]; from: number[]; now: number[]; moved: boolean };
type StripProps = { k: number; a: MotionValue<number>; open: boolean; rivet: () => number[]; over: (x: number, y: number) => boolean; onOver: (c: number | null) => void; onPick: (c: number, at?: number[]) => void };

function Strip({ k, a, open, rivet, over, onOver, onPick }: StripProps) {
  const reduce = useReducedMotion();
  const [held, setHeld] = React.useState(false);
  const [x, y, s] = [useMotionValue(0), useMotionValue(0), useMotionValue(0)]; // s: how much it has straightened in the hand
  const rotate = useTransform(() => (k - 2) * (1.4 + 20.6 * a.get()) * (1 - 0.8 * s.get()));
  const g = React.useRef<Grip | null>(null);
  const place = () => {
    const h = g.current;
    if (!h?.moved) return;
    const [ox, oy] = rivet();
    const [rx, ry] = rot(h.p[0], h.p[1], rotate.get());
    x.set(h.now[0] - ox - rx); // the point you grabbed stays under the finger while the strip turns
    y.set(h.now[1] - oy - ry);
  };
  React.useEffect(() => rotate.on("change", place));
  const release = (drop: boolean) => {
    const h = g.current;
    if (!h) return;
    g.current = null;
    setHeld(false), onOver(null);
    if (drop && (!h.moved || over(h.now[0], h.now[1]))) onPick(k, h.moved ? h.now : undefined);
    if (h.moved || reduce) for (const v of [x, y, s]) animate(v, 0, reduce ? { duration: 0 } : SPRING);
    else animate(y, [0, -16, 0], { duration: 0.36, ease: "easeOut" }); // a tap: the strip hops
  };
  return (
    <motion.button
      type="button" tabIndex={open ? 0 : -1}
      aria-label={`Pintar o evento com a cor ${k + 1}`}
      onClick={(e) => e.detail === 0 && onPick(k)}
      onPointerDown={(e) => {
        if (!open || g.current) return; // closed: the deck itself takes the gesture
        e.currentTarget.setPointerCapture(e.pointerId);
        for (const v of [x, y, s]) v.stop();
        const at = [e.clientX, e.clientY];
        g.current = { p: rot(at[0] - rivet()[0] - x.get(), at[1] - rivet()[1] - y.get(), -rotate.get()), from: at, now: at, moved: false };
        setHeld(true);
      }}
      onPointerMove={(e) => {
        const h = g.current;
        if (!h) return;
        h.now = [e.clientX, e.clientY];
        if (!h.moved && Math.hypot(e.clientX - h.from[0], e.clientY - h.from[1]) > 5) (h.moved = true), animate(s, 1, reduce ? { duration: 0 } : SPRING);
        place();
        onOver(h.moved && over(e.clientX, e.clientY) ? k : null);
      }}
      onPointerUp={() => release(true)}
      onPointerCancel={() => release(false)}
      style={{ x, y, rotate, zIndex: held ? 20 : k }} // back behind its neighbours the moment it is let go
      className="absolute bottom-0 left-1/2 -ml-[21px] h-[156px] w-[42px] origin-[50%_calc(100%-20px)] touch-none cursor-grab rounded-[10px] outline-none active:cursor-grabbing focus-visible:[box-shadow:var(--focus)]"
    >
      <span aria-hidden style={{ background: PAPER }} className="block h-full overflow-hidden rounded-[10px] [box-shadow:inset_0_1px_0_oklch(1_0_0/0.7),0_1px_1px_oklch(0_0_0/0.3),0_8px_12px_-6px_oklch(0_0_0/0.45)]">
        <span style={{ background: `linear-gradient(180deg, color-mix(in oklab, var(${INK[k]}) 90%, white), var(${INK[k]}) 26%, color-mix(in oklab, var(${INK[k]}) 90%, black))` }} className="block h-[66%]" />
      </span>
    </motion.button>
  );
}

export default function Experiment({ core = false }: { /** Só o núcleo: o leque e o cartão que recebe a cor, sem texto. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [deck, card] = [React.useRef<HTMLDivElement>(null), React.useRef<HTMLDivElement>(null)];
  const pull = React.useRef<{ x: number; a: number; moved: boolean } | null>(null);
  const seen = useInView(deck);
  const a = useMotionValue(0);
  const [open, setOpen] = React.useState(false);
  const [near, setNear] = React.useState<number | null>(null);
  const [paint, setPaint] = React.useState({ c: 1, prev: 1, n: 0, from: "50% 100%" });

  const turn = React.useCallback((to: boolean) => {
    setOpen(to);
    animate(a, to ? 1 : 0, reduce ? { duration: 0 } : { type: "spring", stiffness: to ? 150 : 260, damping: to ? 13 : 26 });
  }, [a, reduce]);
  React.useEffect(() => void (seen && turn(true)), [seen, turn]); // it opens itself when it comes on screen

  const rect = (el: React.RefObject<HTMLDivElement | null>) => el.current!.getBoundingClientRect();
  const rivet = () => [rect(deck).left + rect(deck).width / 2, rect(deck).bottom - 20];
  const over = (x: number, y: number) => {
    const r = rect(card);
    return x > r.left - 12 && x < r.right + 12 && y > r.top - 24 && y < r.bottom + 16;
  };
  const pick = (c: number, at?: number[]) => {
    const r = rect(card);
    setPaint((s) => ({ c, prev: s.c, n: s.n + 1, from: at ? `${((at[0] - r.left) / r.width) * 100}% ${((at[1] - r.top) / r.height) * 100}%` : "50% 100%" }));
    navigator.vibrate?.(10);
  };
  const letGo = () => {
    if (pull.current) turn(!pull.current.moved || a.get() > 0.3);
    pull.current = null;
  };
  const ink = `oklch(from var(${INK[paint.c]}) clamp(0.16, (0.59 - l) * 1000, 0.99) 0 0)`;

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center ${core ? "gap-5" : "gap-3 rounded-tile bg-casa-tile px-4"}`}>
      <motion.div
        ref={card} animate={{ scale: near === null ? 1 : 1.04 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 22 }}
        style={{ background: `var(${INK[paint.prev]})` }}
        className={`relative isolate w-full shrink-0 overflow-hidden rounded-[14px] [box-shadow:inset_0_1px_0_oklch(1_0_0/0.25),0_8px_14px_-8px_oklch(0_0_0/0.5)] ${core ? "h-[56px] max-w-[190px]" : "max-w-[252px] px-4 py-2"}`}
      >
        <motion.span key={paint.n} aria-hidden initial={reduce || !paint.n ? false : { clipPath: `circle(0% at ${paint.from})` }} animate={{ clipPath: `circle(150% at ${paint.from})` }} transition={{ duration: 0.5, ease: "easeOut" }} style={{ background: `var(${INK[paint.c]})` }} className="absolute inset-0 -z-10" />
        {!core && (
          <p style={{ color: ink }} className="text-[15px] font-medium leading-tight transition-[color] duration-[var(--dur-base)]">
            Revisão com o cliente <span className="mt-0.5 block text-[13px] font-normal">quinta, 14h às 15h</span>
          </p>
        )}
      </motion.div>
      <div
        ref={deck} data-lab-target=""
        onPointerDown={(e) => {
          if (open) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pull.current = { x: e.clientX, a: a.get(), moved: false };
        }}
        onPointerMove={(e) => {
          const p = pull.current; // closed: pulling either way spreads the deck
          if (!p || (!p.moved && Math.abs(e.clientX - p.x) < 5)) return;
          p.moved = true;
          a.jump(Math.min(1.08, p.a + Math.abs(e.clientX - p.x) / 110));
        }}
        onPointerUp={letGo} onPointerCancel={letGo}
        className={`relative h-[168px] w-[252px] shrink-0 touch-none select-none ${open ? "" : "cursor-ew-resize"}`}
      >
        {INK.map((c, k) => <Strip key={c} k={k} a={a} open={open} rivet={rivet} over={over} onOver={setNear} onPick={pick} />)}
        <button type="button" aria-expanded={open} aria-label={open ? "Fechar o leque" : "Abrir o leque"} onPointerDown={(e) => e.stopPropagation()} onClick={() => turn(!open)} className="absolute -bottom-[2px] left-1/2 z-10 grid size-11 -translate-x-1/2 cursor-pointer place-items-center rounded-full outline-none focus-visible:[box-shadow:var(--focus)]">
          <span className="size-[18px] rounded-full [background:radial-gradient(circle_at_36%_28%,oklch(0.98_0.03_90),oklch(0.76_0.09_82)_46%,oklch(0.48_0.07_70))] [box-shadow:0_1px_2px_oklch(0_0_0/0.5),inset_0_-1px_1px_oklch(0.3_0.05_60/0.5)]" />
        </button>
      </div>
    </div>
  );
}
