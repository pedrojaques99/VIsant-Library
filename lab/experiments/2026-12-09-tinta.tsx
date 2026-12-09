/*
 * TINTA: how often a report repeats, picked by scrolling a short list of words
 * set large and hollow. The list snaps one word into the reading line, and only
 * when it locks does that word take the ink: the solid layer lands on the
 * outline a few pixels off register and slides home, like a second colour pass.
 * While you scroll nothing is inked, so the eye reads "choosing", then "chosen".
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-09-tinta",
  date: "2026-12-09",
  title: "Tinta",
  label: "TINTA",
  hint: "scroll the list · the one that locks takes the ink",
  hintTouch: "deslize até travar",
  formula: "i = round(scrollTop / L) · idle 90 ms → ink(i) · Δ = (5, −3) → (0, 0) (k 380 c 22) · αᵢ = 0 → 1",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "ink-print", intensity: "medium", response: "snap" },
  rationale: "aposta: scroll 4/5, snap 11/17 · exploração: ink-print 0/1, medium 7/15 · dia ímpar: interface plana, a tinta é só tipografia (contorno → cheio), sem papel nem prensa",
  catalogo: {
    nome: "ink-recurrence",
    titulo: "Recorrência a tinta",
    descricao: "Escolher a frequência de um envio rolando uma lista curta de palavras vazadas; a que trava na linha ganha a tinta, com um leve fora de registro que se acerta.",
    tags: ["recorrência", "frequência", "agendamento", "seletor", "rolagem", "tipografia"],
    familia: "controles",
    quando: "Escolher uma entre quatro a oito opções curtas e ordenadas (frequência, prazo, intervalo) em que a palavra é a própria opção.",
    evite: "Listas longas ou que a pessoa precisa buscar (use um select com busca) e opções com descrição.",
  },
};

const OPTS = ["Diário", "Semanal", "Quinzenal", "Mensal", "Trimestral", "Anual"];
const WHEN = ["todo dia", "toda segunda", "a cada 15 dias", "todo dia 1º", "a cada 3 meses", "todo 2 de janeiro"];
const N = OPTS.length;
const OFF = { x: 5, y: -3 }; // the second pass lands off register, then slides home

export default function Experiment({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const L = core ? 64 : 56; // one line, px
  const box = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState(1);
  const [inked, setInked] = React.useState(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const idle = React.useRef(0);

  React.useLayoutEffect(() => {
    box.current?.scrollTo({ top: L }); // born on "Semanal", already inked
  }, [L]);
  React.useEffect(() => () => window.clearTimeout(idle.current), []);

  const lock = (i: number) => {
    setInked(i);
    if (reduce) return;
    x.jump(OFF.x);
    y.jump(OFF.y);
    const s = { type: "spring", stiffness: 380, damping: 22 } as const;
    animate(x, 0, s);
    animate(y, 0, s);
  };

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const i = Math.max(0, Math.min(N - 1, Math.round(e.currentTarget.scrollTop / L)));
    if (i !== at) setAt(i);
    if (i !== inked) setInked(-1); // lift the ink as soon as the word leaves the line
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => lock(i), 90);
  };

  return (
    <div className={`flex h-full w-full flex-col justify-center ${core ? "px-4" : "gap-4 rounded-tile bg-casa-tile p-5"}`}>
      {!core && (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-casa-fg">Relatório de vendas</span>
          <span className="font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">repetir</span>
        </div>
      )}
      <div className="relative" style={{ height: L * 3 }}>
        {/* the reading line: two hairlines and one small mark, the only colour on the card */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 border-y border-casa-line" style={{ top: L, height: L }} />
        <span aria-hidden className="pointer-events-none absolute left-0 h-[12px] w-[3px] -translate-y-1/2 rounded-full bg-[var(--chart-1)]" style={{ top: L * 1.5 }} />
        <div
          ref={box}
          data-lab-target=""
          tabIndex={0}
          role="listbox"
          aria-label="Repetir o relatório"
          aria-activedescendant={`tinta-${at}`}
          onScroll={onScroll}
          onKeyDown={(e) => {
            const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            box.current?.scrollTo({ top: Math.max(0, Math.min(N - 1, at + d)) * L, behavior: reduce ? "auto" : "smooth" });
          }}
          className="relative h-full touch-pan-y snap-y snap-mandatory overflow-y-scroll outline-none [mask-image:linear-gradient(180deg,transparent,black_30%,black_70%,transparent)] [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
        >
          <ul style={{ paddingBlock: L }}>
            {OPTS.map((w, i) => (
              <li
                key={w}
                id={`tinta-${i}`}
                role="option"
                aria-selected={i === inked}
                style={{ height: L }}
                className={`relative flex snap-center items-center pl-4 font-semibold leading-none tracking-[-0.045em] ${core ? "text-[46px]" : "text-[40px]"}`}
              >
                {/* the plate: the word as an outline, always there */}
                <span className="text-transparent [-webkit-text-stroke:1px_var(--casa-fg-2)]">{w}</span>
                {/* the ink: the same word, solid, only on the locked line */}
                <motion.span
                  aria-hidden
                  style={i === inked ? { x, y } : undefined}
                  className={`absolute left-4 text-casa-fg transition-opacity ${i === inked ? "opacity-100 duration-[var(--dur-fast)]" : "opacity-0 duration-[var(--dur-base)]"}`}
                >
                  {w}
                </motion.span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {!core && (
        <p aria-live="polite" className="text-[13px] leading-snug text-casa-fg-2">
          {inked >= 0 ? `Chega no seu e-mail ${WHEN[inked]}, às 8h.` : "Solte pra escolher."}
        </p>
      )}
    </div>
  );
}
