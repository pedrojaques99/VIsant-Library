/*
 * FRASE: a scheduling rule written as one sentence, with split-flap tiles set
 * where the choices are. Swipe a tile and its flap falls to the next value, so
 * what you read is exactly what will be saved, with no form to translate.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-11-30-frase",
  date: "2026-11-30",
  title: "Frase de agendamento",
  label: "FRASE",
  hint: "scroll a flap to rewrite the rule",
  hintTouch: "deslize uma plaqueta pra cima",
  formula: "p = scrollTop / 24 · θ = p<½ ? -180p : 180(1-p)",
  rules: [
    "one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state",
    "tactile-object", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion",
    "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf",
  ],
  status: "candidate",
  tags: { input: "scroll", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "componente do dia a partir de Zello (behance/ui-ux): a frase como configuração. desvio: scroll (3/4) porque os componentes em avaliação já usam press e drag.",
  kind: "component",
  inspiration: "As decisões entram como peças encaixadas dentro de uma frase corrida, então ler a frase já é conferir a configuração.",
  sketches: [
    "Lacunas com janelinhas que correm de lado dentro da frase: perdeu porque cada valor muda a largura da linha e o texto pula no celular.",
    "Frase com tomadas onde se encaixam fichas arrastadas de uma bandeja: perdeu porque repete arrastar e exige pontaria demais em 375px.",
  ],
  source: {
    title: "Zello | Real Estate Website Design",
    url: "https://www.behance.net/gallery/258198621/Zello-Real-Estate-Website-Design",
    studio: "Wolf Pixel, Maniruzzaman Jubayer +2",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-11-30-zello-real-estate-website-design/ref-1.png",
      "lab/.refs/2026-11-30-zello-real-estate-website-design/ref-2.png",
      "lab/.refs/2026-11-30-zello-real-estate-website-design/ref-3.png",
    ],
  },
  catalogo: {
    nome: "flap-sentence",
    titulo: "Frase de agendamento",
    descricao: "Regra escrita como frase, com plaquetas split-flap no lugar das escolhas: deslize uma plaqueta e a frase se reescreve.",
    tags: ["frase", "agendamento", "split-flap", "seletor", "automação", "relatório"],
    familia: "controles",
    quando: "Configurar uma regra curta com poucas escolhas, como envio de relatório ou lembrete.",
    evite: "Regras com muitas condições ou listas de opções longas.",
  },
};

const STEP = 24; // px of scroll per value: a short flick turns one flap
const SLOTS = [
  { name: "Frequência", values: ["todo dia", "toda semana", "todo mês"], first: 1, width: 124 },
  { name: "Horário", values: ["07:00", "09:00", "12:00", "18:00"], first: 1, width: 78 },
  { name: "Canal", values: ["e-mail", "WhatsApp", "Slack"], first: 0, width: 106 },
];
const mix = (c: string, p: number) => `color-mix(in srgb, var(${c}) ${p}%, transparent)`;
const CASE = `0 0 0 1px ${mix("--casa-bg", 70)}, inset 0 1px 0 ${mix("--casa-fg", 16)}, 0 4px 10px ${mix("--casa-bg", 80)}, 0 20px 30px -16px ${mix("--casa-bg", 95)}`;
const TILE = `0 1px 0 ${mix("--casa-fg", 14)}, 0 3px 5px ${mix("--casa-bg", 90)}, 0 8px 12px -6px ${mix("--casa-bg", 90)}`;

/** One half of a tile: the word is full height, the half clips it. */
function Half({ text, top }: { text: string; top: boolean }) {
  return (
    <span className={`absolute inset-x-0 h-1/2 overflow-hidden ${top ? "top-0 rounded-t-[8px] [background:linear-gradient(180deg,color-mix(in_srgb,var(--casa-fg)_16%,var(--casa-tile-2)),var(--casa-tile-2))]" : "bottom-0 rounded-b-[8px] [background:linear-gradient(180deg,var(--casa-tile),color-mix(in_srgb,var(--casa-fg)_8%,var(--casa-tile)))]"}`}>
      <span className={`absolute inset-x-0 flex h-[44px] items-center justify-center whitespace-nowrap font-casa-mono text-[13px] font-semibold uppercase tracking-wide text-casa-fg ${top ? "top-0" : "bottom-0"}`}>{text}</span>
    </span>
  );
}

function Flap({ slot, value, onValue, target }: { slot: (typeof SLOTS)[number]; value: number; onValue: (i: number) => void; target?: boolean }) {
  const reduce = useReducedMotion();
  const { values, width, name } = slot;
  const last = values.length - 1;
  const ref = React.useRef<HTMLDivElement>(null);
  const [page, setPage] = React.useState(slot.first);
  const p = useMotionValue(slot.first);
  const frac = useTransform(p, (v) => (reduce ? 0 : v - Math.floor(v)));
  const upper = useTransform(frac, (f) => (f < 0.5 ? -180 * f : -90));
  const lower = useTransform(frac, (f) => (f >= 0.5 ? 180 * (1 - f) : 90));
  const upperOn = useTransform(frac, (f) => (f < 0.5 ? 1 : 0));
  const lowerOn = useTransform(frac, (f) => (f >= 0.5 ? 1 : 0));

  React.useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = slot.first * STEP;
  }, [slot.first]);

  const go = (i: number) => ref.current?.scrollTo({ top: i * STEP, behavior: reduce ? "auto" : "smooth" });
  const now = values[reduce ? value : page];
  const next = values[Math.min((reduce ? value : page) + (reduce ? 0 : 1), last)];

  return (
    <span style={{ width, boxShadow: TILE }} className="relative mx-0.5 inline-block h-[44px] rounded-[8px] align-middle [perspective:240px]">
      <span aria-hidden>
        <Half text={next} top />
        <Half text={now} top={false} />
        <motion.span style={{ rotateX: upper, opacity: upperOn }} className="absolute inset-x-0 top-0 h-1/2 origin-bottom [backface-visibility:hidden]">
          <span className="relative block h-[44px]"><Half text={now} top /></span>
        </motion.span>
        <motion.span style={{ rotateX: lower, opacity: lowerOn }} className="absolute inset-x-0 bottom-0 h-1/2 origin-top [backface-visibility:hidden]">
          <span className="absolute inset-x-0 bottom-0 block h-[44px]"><Half text={next} top={false} /></span>
        </motion.span>
        {/* hinge: the slit and the two pins */}
        <span className="absolute inset-x-0 top-1/2 h-px bg-casa-bg opacity-60" />
        <span className="absolute -left-[2px] top-1/2 -mt-[4px] h-[8px] w-[4px] rounded-full bg-casa-fg-3" />
        <span className="absolute -right-[2px] top-1/2 -mt-[4px] h-[8px] w-[4px] rounded-full bg-casa-fg-3" />
      </span>
      {/* the native scroller on top is the only thing the finger touches */}
      <div
        ref={ref}
        data-lab-target={target ? "" : undefined}
        role="spinbutton"
        tabIndex={0}
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={value}
        aria-valuetext={values[value]}
        onScroll={(e) => {
          const v = Math.max(0, Math.min(last, e.currentTarget.scrollTop / STEP));
          p.set(v);
          setPage(Math.floor(v));
          const i = Math.round(v);
          if (i !== value) {
            onValue(i);
            navigator.vibrate?.(5);
          }
        }}
        onClick={() => go(value === last ? 0 : value + 1)}
        onKeyDown={(e) => {
          const to = e.key === "ArrowUp" ? value + 1 : e.key === "ArrowDown" ? value - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
          if (to === null) return;
          e.preventDefault();
          go(Math.max(0, Math.min(last, to)));
        }}
        className="absolute inset-x-0 -inset-y-1.5 cursor-ns-resize touch-pan-y snap-y snap-mandatory overflow-y-scroll overscroll-contain rounded-[8px] outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)]"
      >
        <div className="relative" style={{ height: 56 + last * STEP }}>
          {values.map((v, i) => (
            <span key={v} aria-hidden style={{ top: i * STEP }} className="absolute left-0 h-px w-full snap-start" />
          ))}
        </div>
      </div>
    </span>
  );
}

export default function Frase() {
  const [picked, setPicked] = React.useState(() => SLOTS.map((s) => s.first));
  const [saved, setSaved] = React.useState<string | null>(null);
  const rule = SLOTS.map((s, i) => s.values[picked[i]]);
  const key = rule.join("|");
  const done = saved === key;
  const flap = (i: number) => (
    <Flap slot={SLOTS[i]} value={picked[i]} target={i === 0} onValue={(v) => setPicked((old) => old.map((o, j) => (j === i ? v : o)))} />
  );

  return (
    <div className="isolate flex h-full min-h-[280px] w-full select-none items-center justify-center rounded-tile bg-casa-tile p-2">
      <div style={{ boxShadow: CASE }} className="w-full max-w-[300px] rounded-[18px] p-4 [background:linear-gradient(165deg,var(--casa-tile-2),var(--casa-bg))]">
        <div className="text-[17px] leading-[56px] text-casa-fg-2">
          Enviar o relatório {flap(0)} às {flap(1)} por {flap(2)}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-casa-line pt-3">
          <span aria-live="polite" className="flex items-center gap-2 font-casa-mono text-[10px] uppercase tracking-[0.14em] text-casa-fg-3">
            <span className={`size-[7px] rounded-full ${done ? "bg-[var(--chart-2)] [box-shadow:0_0_8px_var(--chart-2)]" : "bg-casa-line"}`} />
            {done ? "rotina salva" : "não salva"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSaved(key);
              navigator.vibrate?.([8, 30, 8]);
            }}
            disabled={done}
            style={{ boxShadow: TILE }}
            className="h-11 rounded-control bg-casa-fg px-4 font-casa-mono text-[11px] uppercase tracking-wider text-casa-bg outline-none transition-transform focus-visible:[box-shadow:var(--focus)] active:translate-y-px disabled:opacity-40"
          >
            {done ? "Salva" : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}
