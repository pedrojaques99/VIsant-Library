/*
 * VOZ: pick the tone of a reply by scrolling it. The same answer is rewritten
 * four ways and each tone has its own typography (Formal is long and light,
 * Direto is short and heavy), so you read the tone before you read the words.
 * A native scroller drives it: every 56px is a tone, the words come in one by
 * one on a spring and the marker on the rail follows on its own spring.
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-13-voz",
  date: "2026-12-13",
  title: "Voz",
  label: "VOZ",
  hint: "scroll to change the tone",
  hintTouch: "deslize pra trocar o tom",
  formula: "i = round(scrollTop / 56) · rail = spring(i, k 260 c 26) · word j: y .4em→0, delay 30ms·j",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "typography", intensity: "subtle", response: "spring" },
  rationale: "aposta: scroll 8/10, typography 8/11, subtle 23/36 · exploração: spring 11/22 · dia ímpar: interface plana, quem muda é a própria frase (peso, tamanho, ritmo), sem objeto",
  catalogo: {
    nome: "tone-rewrite",
    titulo: "Tom da resposta",
    descricao: "Escolher o tom de uma resposta reescrita rolando por ela: cada tom tem a própria tipografia, então a frase mostra o tom antes de ser lida.",
    tags: ["tom de voz", "reescrever", "IA", "resposta", "tipografia", "rolagem"],
    familia: "controles",
    quando: "Assistente de escrita, resposta a cliente ou e-mail gerado em que a pessoa escolhe entre poucas versões do mesmo texto.",
    evite: "Mais de cinco versões ou textos longos, que não cabem numa frase só.",
  },
};

const TONES = [
  { name: "Formal", text: "Informamos que a entrega será feita na segunda-feira.", cls: "text-[19px] font-light leading-[1.3] tracking-[-0.005em] text-casa-fg" },
  { name: "Direto", text: "Entrega na segunda.", cls: "text-[36px] font-extrabold leading-[0.98] tracking-[-0.045em] text-casa-fg" },
  { name: "Gentil", text: "Que tal receber na segunda? A gente capricha.", cls: "text-[23px] font-normal leading-[1.2] tracking-[-0.015em] text-casa-fg" },
  { name: "Animado", text: "Segunda chega, prontinho!", cls: "text-[30px] font-semibold leading-[1.02] tracking-[-0.035em] text-[var(--voz)]" },
];
const N = TONES.length;
const STEP = 56;
const START = 1;
const ROW = 32; // rail row height

export default function Experiment({ core = false }: { /** Só o núcleo: a frase e o trilho, sem título nem nomes. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const grab = React.useRef<{ y: number; top: number } | null>(null); // the mouse drags; a finger scrolls natively
  const dragged = React.useRef(false);
  const [at, setAt] = React.useState(START);
  const rail = useSpring(START, { stiffness: 260, damping: 26 });
  const railY = useTransform(rail, (v) => v * ROW);
  const max = (N - 1) * STEP;
  const t = TONES[at];

  React.useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = START * STEP;
  }, []);

  const go = (i: number) => box.current?.scrollTo({ top: ((i + N) % N) * STEP, behavior: reduce ? "auto" : "smooth" });

  return (
    <div className={`relative flex h-full w-full flex-col justify-center [--voz:var(--chart-2)] ${core ? "px-6" : "gap-4 rounded-tile bg-casa-tile px-6 py-6"}`}>
      {!core && <span className="text-[13px] text-casa-fg-2">Resposta ao cliente</span>}
      <div className="flex items-center gap-5">
        {/* the rail: names on the page, dots in the grid */}
        <div aria-hidden className="relative shrink-0" style={{ height: N * ROW, width: core ? 10 : 76 }}>
          <motion.span style={{ y: reduce ? at * ROW : railY }} className="absolute left-0 top-[13px] block h-[6px] w-[6px] rounded-full bg-[var(--voz)]" />
          {TONES.map((x, i) => (
            <span key={x.name} style={{ top: i * ROW }} className={`absolute left-0 flex h-8 items-center transition-colors duration-[var(--dur-base)] ${core ? "" : "pl-4 text-[13px]"} ${i === at ? "text-casa-fg" : "text-casa-fg-3"}`}>
              {core ? <span className="ml-[1px] block size-[4px] rounded-full bg-current" /> : x.name}
            </span>
          ))}
        </div>
        {/* the sentence, typeset by its tone */}
        <div className="relative min-h-[150px] flex-1 self-stretch">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={at}
              aria-hidden
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.12 } }}
              className={`absolute inset-x-0 top-1/2 -translate-y-1/2 text-balance ${t.cls}`}
            >
              {t.text.split(" ").map((w, j) => (
                <motion.span
                  key={j}
                  className="inline-block whitespace-pre"
                  initial={reduce ? false : { y: "0.4em", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 28, delay: j * 0.03 }}
                >
                  {w + " "}
                </motion.span>
              ))}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
      {!core && <span aria-live="polite" className="text-[13px] text-casa-fg-2">{`Tom ${t.name.toLowerCase()} · toque pra trocar`}</span>}
      {/* the native scroller on top is what the finger and the wheel move */}
      <div
        ref={box}
        data-lab-target=""
        role="slider"
        tabIndex={0}
        aria-label="Tom da resposta"
        aria-valuemin={0}
        aria-valuemax={N - 1}
        aria-valuenow={at}
        aria-valuetext={`${t.name}: ${t.text}`}
        onScroll={(e) => {
          const v = Math.max(0, Math.min(N - 1, e.currentTarget.scrollTop / STEP));
          const i = Math.round(v);
          rail.set(v);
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
          if (dragged.current) go(Math.round(e.currentTarget.scrollTop / STEP)); // land on a tone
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
          {TONES.map((x, i) => (
            <span key={x.name} aria-hidden style={{ top: i * STEP }} className="absolute left-0 h-px w-full snap-start" />
          ))}
        </div>
      </div>
    </div>
  );
}
