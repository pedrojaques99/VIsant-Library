/*
 * FRASE v2: a scheduling rule written as one sentence, with split-flap tiles set
 * where the choices are. Now the whole board answers the hand: the tiles show the
 * cards stacked behind them and take a tap on either half (up = back, down =
 * forward) as well as a swipe; every change ripples through a row of small flaps
 * that spells the next send, and saving flips the status row from draft to on.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-12-11-frase-v2",
  date: "2026-12-11",
  title: "Frase de agendamento v2",
  label: "FRASE",
  hint: "scroll or tap a flap · the board answers",
  hintTouch: "deslize ou toque numa plaqueta",
  formula: "p = scrollTop / 24 · θ = p<½ ? -180p : 180(1-p) · próximo(f, h) → flapᵢ delay 28i ms",
  rules: [
    "one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid",
    "tactile-object", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion",
    "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf",
  ],
  status: "candidate",
  tags: { input: "scroll", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "revisão de 2026-11-30-frase (aprovada, \"quase bom, reescreva pra ficar mais interativo\"). Mantém o estilo físico da original (split-flap) e o combo dela.",
  revisionOf: "2026-11-30-frase",
  revisionNote: "\"Mais interativo\" = a frase deixa de ser um formulário que só muda quando você acerta o scroll invisível: as plaquetas mostram as cartas empilhadas atrás e viram também com um toque (metade de cima volta, de baixo avança), cada troca faz uma fileira de plaquetas pequenas virar em cascata soletrando o próximo envio, e salvar vira o status de rascunho pra ativa na mesma cascata.",
  kind: "component",
  inspiration: "As decisões entram como peças encaixadas dentro de uma frase corrida, então ler a frase já é conferir a configuração.",
  sketches: [
    "Arrastar a plaqueta com o dedo e ela girar presa ao dedo, sem scroll nativo: perdeu porque prende a rolagem da página no celular e a v1 já fazia a aba acompanhar o deslize.",
    "Frase que ganha uma quarta lacuna (dia da semana) quando a frequência vira semanal: perdeu porque a linha muda de largura e pula no celular, e mais escolha não é mais interação.",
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
    nome: "flap-rule",
    titulo: "Regra em plaquetas",
    descricao: "Regra escrita como frase com plaquetas split-flap no lugar das escolhas; cada troca faz o quadro soletrar o próximo envio em cascata.",
    tags: ["frase", "agendamento", "split-flap", "seletor", "automação", "próximo envio"],
    familia: "controles",
    quando: "Configurar uma regra curta com poucas escolhas e mostrar na hora quando ela vai rodar.",
    evite: "Regras com muitas condições ou listas de opções longas.",
  },
};

const STEP = 24; // px of scroll per value: a short flick turns one flap
const SLOTS = [
  { name: "Frequência", values: ["todo dia", "toda semana", "todo mês"], first: 1, width: 124 },
  { name: "Horário", values: ["07:00", "09:00", "12:00", "18:00"], first: 1, width: 78 },
  { name: "Canal", values: ["e-mail", "WhatsApp", "Slack"], first: 0, width: 106 },
];
const DAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const mix = (c: string, p: number) => `color-mix(in srgb, var(${c}) ${p}%, transparent)`;
const CASE = `0 0 0 1px ${mix("--casa-bg", 70)}, inset 0 1px 0 ${mix("--casa-fg", 16)}, 0 4px 10px ${mix("--casa-bg", 80)}, 0 20px 30px -16px ${mix("--casa-bg", 95)}`;
const TILE = `0 1px 0 ${mix("--casa-fg", 14)}, 0 3px 5px ${mix("--casa-bg", 90)}, 0 8px 12px -6px ${mix("--casa-bg", 90)}`;
const TOP = "[background:linear-gradient(180deg,color-mix(in_srgb,var(--casa-fg)_16%,var(--casa-tile-2)),var(--casa-tile-2))]";
const BOT = "[background:linear-gradient(180deg,var(--casa-tile),color-mix(in_srgb,var(--casa-fg)_8%,var(--casa-tile)))]";

/** When the rule fires next, from now: the line the board spells. */
function next(freq: number, time: string) {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
  if (freq === 0 && t <= d) t.setDate(t.getDate() + 1);
  if (freq === 1) t.setDate(t.getDate() + (((8 - t.getDay()) % 7) || (t > d ? 0 : 7))); // next Monday
  if (freq === 2) t.setMonth(t.getMonth() + 1, 1);
  const dd = String(t.getDate()).padStart(2, "0");
  const mm = String(t.getMonth() + 1).padStart(2, "0");
  return `${DAYS[t.getDay()]} ${dd}/${mm} ${time}`;
}

/** A row of small flaps: a changed letter falls in, one after the other. */
function Board({ text, tone }: { text: string; tone: string }) {
  const reduce = useReducedMotion();
  return (
    <span aria-hidden className="flex gap-[2px] [perspective:160px]">
      {[...text].map((ch, i) => (
        <span key={i} style={{ boxShadow: TILE }} className={`relative flex h-[22px] w-[13px] items-center justify-center overflow-hidden rounded-[3px] ${BOT}`}>
          <motion.span
            key={ch}
            initial={reduce ? false : { rotateX: -90, opacity: 0.4 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ delay: i * 0.028, type: "spring", stiffness: 520, damping: 30 }}
            className={`origin-top font-casa-mono text-[12px] font-semibold leading-none ${tone}`}
          >
            {ch === " " ? " " : ch}
          </motion.span>
          <span className="absolute inset-x-0 top-1/2 h-px bg-casa-bg opacity-50" />
        </span>
      ))}
    </span>
  );
}

function Half({ text, top }: { text: string; top: boolean }) {
  return (
    <span className={`absolute inset-x-0 h-1/2 overflow-hidden ${top ? `top-0 rounded-t-[8px] ${TOP}` : `bottom-0 rounded-b-[8px] ${BOT}`}`}>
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

  const go = (i: number) => ref.current?.scrollTo({ top: Math.max(0, Math.min(last, i)) * STEP, behavior: reduce ? "auto" : "smooth" });
  const now = values[reduce ? value : page];
  const nxt = values[Math.min((reduce ? value : page) + (reduce ? 0 : 1), last)];

  return (
    <span style={{ width }} className="relative mx-0.5 inline-block h-[44px] align-middle [perspective:240px]">
      {/* the cards waiting behind: two edges, one per value still ahead */}
      <span aria-hidden className={`absolute inset-x-[3px] -bottom-[3px] h-2 rounded-b-[8px] ${BOT} opacity-70 transition-opacity ${value < last ? "" : "opacity-0"}`} />
      <span aria-hidden className={`absolute inset-x-[6px] -bottom-[6px] h-2 rounded-b-[8px] ${BOT} opacity-40 transition-opacity ${value < last - 1 ? "" : "opacity-0"}`} />
      <span aria-hidden style={{ boxShadow: TILE }} className="absolute inset-0 rounded-[8px]">
        <Half text={nxt} top />
        <Half text={now} top={false} />
        <motion.span style={{ rotateX: upper, opacity: upperOn }} className="absolute inset-x-0 top-0 h-1/2 origin-bottom [backface-visibility:hidden]">
          <span className="relative block h-[44px]"><Half text={now} top /></span>
        </motion.span>
        <motion.span style={{ rotateX: lower, opacity: lowerOn }} className="absolute inset-x-0 bottom-0 h-1/2 origin-top [backface-visibility:hidden]">
          <span className="absolute inset-x-0 bottom-0 block h-[44px]"><Half text={nxt} top={false} /></span>
        </motion.span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-casa-bg opacity-60" />
        <span className="absolute -left-[2px] top-1/2 -mt-[4px] h-[8px] w-[4px] rounded-full bg-casa-fg-3" />
        <span className="absolute -right-[2px] top-1/2 -mt-[4px] h-[8px] w-[4px] rounded-full bg-casa-fg-3" />
      </span>
      {/* the native scroller on top is the only thing the finger touches; a tap turns by halves */}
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
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const up = e.clientY < r.top + r.height / 2;
          go(up ? (value === 0 ? last : value - 1) : value === last ? 0 : value + 1);
        }}
        onKeyDown={(e) => {
          const to = e.key === "ArrowUp" ? value + 1 : e.key === "ArrowDown" ? value - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
          if (to === null) return;
          e.preventDefault();
          go(to);
        }}
        className="absolute inset-x-0 -inset-y-1.5 cursor-ns-resize touch-pan-y snap-y snap-mandatory overflow-y-scroll rounded-[8px] outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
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

export default function Frase({ core = false }: { /** Só o núcleo: uma plaqueta e o quadro do próximo envio, sem frase nem botão. */ core?: boolean } = {}) {
  const [picked, setPicked] = React.useState(() => SLOTS.map((s) => s.first));
  const [saved, setSaved] = React.useState<string | null>(null);
  const [when, setWhen] = React.useState("");
  const key = SLOTS.map((s, i) => s.values[picked[i]]).join("|");
  const done = saved === key;
  React.useEffect(() => setWhen(next(picked[0], SLOTS[1].values[picked[1]])), [picked]);
  const set = (i: number) => (v: number) => setPicked((old) => old.map((o, j) => (j === i ? v : o)));
  const flap = (i: number) => <Flap slot={SLOTS[i]} value={picked[i]} target={i === 0} onValue={set(i)} />;

  if (core)
    return (
      <div className="isolate flex h-full min-h-[240px] w-full select-none flex-col items-center justify-center gap-9">
        <div className="scale-[1.8]">
          <Flap slot={SLOTS[1]} value={picked[1]} target onValue={set(1)} />
        </div>
        {when && <Board text={when} tone="text-casa-fg" />}
      </div>
    );

  return (
    <div className="isolate flex h-full min-h-[280px] w-full select-none items-center justify-center rounded-tile bg-casa-tile p-2">
      <div style={{ boxShadow: CASE }} className="w-full max-w-[300px] rounded-[18px] p-4 [background:linear-gradient(165deg,var(--casa-tile-2),var(--casa-bg))]">
        <div className="text-[17px] leading-[56px] text-casa-fg-2">
          Enviar o relatório {flap(0)} às {flap(1)} por {flap(2)}
        </div>
        <div className="mt-3 flex flex-col gap-2 border-t border-casa-line pt-3">
          <span className="sr-only" aria-live="polite">Próximo envio {when}. {done ? "Rotina ativa." : "Rotina não salva."}</span>
          <span className="text-[12px] text-casa-fg-2">Próximo envio</span>
          {when && <Board text={when} tone="text-casa-fg" />}
          <span className="flex items-center justify-between gap-3">
            <Board text={done ? "ATIVA    " : "RASCUNHO "} tone={done ? "text-[var(--chart-2)]" : "text-casa-fg-3"} />
            <button
              type="button"
              onClick={() => {
                setSaved(key);
                navigator.vibrate?.([8, 30, 8]);
              }}
              disabled={done}
              style={{ boxShadow: TILE }}
              className="h-11 shrink-0 rounded-control bg-casa-fg px-4 font-casa-mono text-[12px] uppercase tracking-wider text-casa-bg outline-none transition-transform focus-visible:[box-shadow:var(--focus)] active:translate-y-px disabled:opacity-40"
            >
              {done ? "Salva" : "Salvar"}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
