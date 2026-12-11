/*
 * BILHETE: how many tickets, picked by pulling them off a roll. Scroll and the
 * paper strip feeds up out of a red enamel dispenser one ticket at a time; it
 * snaps on each perforation, the mouth of the box gives, and the number on the
 * ticket that just came out is the count. More people, more paper in your hand.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-10-bilhete",
  date: "2026-12-10",
  title: "Bilhete",
  label: "BILHETE",
  hint: "scroll to pull tickets · one per person",
  hintTouch: "deslize pra cima pra puxar",
  formula: "k = round(scrollTop / T) + 1 · snap end @ slot · mouth y = 2.2 → 0 px (k 700 c 18) per perforation",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "other", intensity: "subtle", response: "snap" },
  rationale: "aposta: scroll 4/5, subtle 14/22, snap 11/17 · exploração: other 0/2 · dia par: objeto físico, um rolo de bilhetes de papel saindo de um dispensador esmaltado",
  catalogo: {
    nome: "ticket-roll",
    titulo: "Rolo de bilhetes",
    descricao: "Escolher quantos ingressos puxando bilhetes de um rolo: cada um sai do dispensador, trava no picote e o número do último é a quantidade.",
    tags: ["quantidade", "ingressos", "reserva", "pessoas", "seletor", "rolagem"],
    familia: "controles",
    quando: "Escolher uma quantidade pequena de pessoas ou lugares (1 a 8) num checkout de evento, cinema ou reserva de mesa.",
    evite: "Quantidades grandes ou livres (use um campo numérico) e telas densas de formulário.",
  },
};

const N = 8;
const PRICE = 32;
const m = (a: number, x: string, y: string) => `color-mix(in oklab, ${x} ${a}%, ${y})`;
const RED = "var(--enamel)"; // the theme's red, held deep in dark mode so the enamel never goes pink
const ENAMEL = `linear-gradient(180deg, ${m(62, RED, "white")} 0, ${RED} 14%, ${m(86, RED, "black")} 62%, ${m(58, RED, "black")} 100%)`;
const PAPER = `linear-gradient(176deg, oklch(0.975 0.02 85), oklch(0.93 0.035 80))`;
const notch = `radial-gradient(circle 7px at 0 100%, transparent 96%, black) left / 51% 100% no-repeat, radial-gradient(circle 7px at 100% 100%, transparent 96%, black) right / 51% 100% no-repeat`;
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23g)'/%3E%3C/svg%3E")`;

export default function Experiment({ core = false }: { /** Só o núcleo: o dispensador e o rolo, sem sessão nem total. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const T = core ? 62 : 56; // one ticket, px
  const S = T * 2.6; // slot line, from the top of the window
  const H = S + (core ? 64 : 58); // the dispenser covers S…H
  const W = core ? 188 : 172;
  const box = React.useRef<HTMLDivElement>(null);
  const [k, setK] = React.useState(2);
  const mouth = useMotionValue(0);

  React.useLayoutEffect(() => {
    box.current?.scrollTo({ top: T }); // born with two tickets out
  }, [T]);

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const next = Math.max(1, Math.min(N, Math.round(e.currentTarget.scrollTop / T) + 1));
    if (next === k) return;
    setK(next);
    navigator.vibrate?.(6);
    if (reduce) return;
    mouth.jump(2.2); // the mouth gives a little as the perforation passes
    animate(mouth, 0, { type: "spring", stiffness: 700, damping: 18 });
  };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center [--enamel:var(--destructive)] dark:[--enamel:color-mix(in_oklab,var(--destructive)_72%,black)] ${core ? "" : "gap-4 rounded-tile bg-casa-tile p-5"}`}>
      {!core && (
        <div className="flex w-full items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-casa-fg">Sessão das 21h</span>
          <span className="font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">sala 2</span>
        </div>
      )}
      <div className="relative" style={{ width: W + 56, height: H }}>
        <div
          ref={box}
          data-lab-target=""
          tabIndex={0}
          role="spinbutton"
          aria-label="Quantidade de ingressos"
          aria-valuemin={1}
          aria-valuemax={N}
          aria-valuenow={k}
          aria-valuetext={`${k} ${k === 1 ? "ingresso" : "ingressos"}`}
          onScroll={onScroll}
          onKeyDown={(e) => {
            const d = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            box.current?.scrollTo({ top: (Math.max(1, Math.min(N, k + d)) - 1) * T, behavior: reduce ? "auto" : "smooth" });
          }}
          style={{ scrollPaddingBottom: H - S }}
          className="absolute inset-0 touch-pan-y snap-y snap-mandatory overflow-y-scroll rounded-[var(--r-control)] outline-none [mask-image:linear-gradient(180deg,transparent,black_42%)] [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
        >
          <ol className="mx-auto" style={{ width: W, paddingTop: S - T, paddingBottom: H - S }}>
            {Array.from({ length: N }, (_, i) => (
              <li
                key={i}
                style={{ height: T, background: PAPER, mask: notch, WebkitMask: notch }}
                className="relative flex snap-end items-center justify-between overflow-hidden px-4"
              >
                <span aria-hidden className="absolute inset-0 opacity-[0.22] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
                <span aria-hidden className="absolute inset-x-3 bottom-0 border-b-2 border-dotted border-[oklch(0.74_0.03_75)]" />
                <span className="relative font-casa-mono text-[12px] uppercase tracking-[0.2em] text-[oklch(0.42_0.03_70)]">admite 1</span>
                <span
                  className="relative font-semibold tabular-nums leading-none tracking-[-0.04em] transition-colors duration-[var(--dur-base)]"
                  style={{ fontSize: core ? 34 : 30, color: i === k - 1 ? m(92, RED, "black") : "oklch(0.36 0.02 70)" }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </li>
            ))}
          </ol>
        </div>
        {/* the dispenser: red enamel, a dark mouth the paper feeds out of, one soft highlight, contact shadow */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0" style={{ top: S - 6 }}>
          <div
            className="absolute inset-0 rounded-t-[20px] rounded-b-[14px] [box-shadow:inset_0_1px_0_color-mix(in_oklab,white_55%,transparent),inset_0_-3px_6px_color-mix(in_oklab,black_28%,transparent),0_1px_2px_color-mix(in_oklab,black_30%,transparent),0_14px_26px_-10px_color-mix(in_oklab,black_45%,transparent)]"
            style={{ background: ENAMEL }}
          />
          <div className="absolute inset-x-6 top-[5px] h-[34%] rounded-t-[16px] bg-gradient-to-b from-[color-mix(in_oklab,white_30%,transparent)] to-transparent" />
          <motion.div style={{ y: mouth, width: W + 12, x: "-50%" }} className="absolute left-1/2 top-[3px] h-[9px] rounded-full bg-[oklch(0.16_0.02_25)] [box-shadow:inset_0_2px_3px_black,0_1px_0_color-mix(in_oklab,white_35%,transparent)]" />
          <span className="absolute bottom-3 left-1/2 h-[6px] w-[38%] -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,black_22%,transparent)] [box-shadow:inset_0_1px_1px_color-mix(in_oklab,black_35%,transparent),0_1px_0_color-mix(in_oklab,white_25%,transparent)]" />
        </div>
      </div>
      {!core && (
        <p aria-live="polite" className="flex w-full items-baseline justify-between text-[13px] text-casa-fg-2">
          <span>
            <span className="font-medium text-casa-fg">{k}</span> {k === 1 ? "ingresso" : "ingressos"}
          </span>
          <span className="font-casa-mono tabular-nums">R$ {(k * PRICE).toFixed(2).replace(".", ",")}</span>
        </p>
      )}
    </div>
  );
}
