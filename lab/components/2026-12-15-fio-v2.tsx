/*
 * FIO v2: the same wire and glass tubes, with nothing written above them. The
 * limit now rides on the wire itself, a small enamel tag with a bell and the
 * number, so the piece reads as "warn me below this" at a glance.
 *
 * FIO: set the level that should warn you by dragging a taut wire across a row of
 * glass tubes, one per day, each filled with light. Every tube that does not reach
 * the wire loses its light and turns to ink, so the limit is chosen by seeing which
 * days would have warned you. The wire bows with the speed of the drag and hums
 * back to straight when it lands on the next whole step.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-12-15-fio-v2",
  date: "2026-12-15",
  title: "Fio de alerta v2",
  label: "FIO",
  hint: "drag the wire to set the warning level",
  hintTouch: "arraste o fio pra cima ou pra baixo",
  formula: "limite = round(y/h · 100 / 5) · 5 · aviso = Σ (dia < limite) · flecha = v (k 420 c 9)",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "light", intensity: "subtle", response: "snap" },
  rationale: "revisão de 2026-12-02-fio (aprovada) a pedido do dono: tirar os rótulos de cima e deixar o propósito no próprio objeto. mantém o estilo físico da original. origem: componente do dia a partir de Healthcare App (behance/ui-ux): luz que preenche e tinta só no que pede atenção. dia par: objeto físico (tubos de vidro e um fio esticado). input drag porque a interação usa pointer e a revisão usa press.",
  kind: "component",
  revisionOf: "2026-12-02-fio",
  revisionNote: "“Sem propósito” + “tirar a quantidade de label de cima” = saem a frase “Avisar abaixo de…” e a contagem de dias; o propósito passa a morar no próprio fio, numa plaquinha com sino e o número do limite que corre junto com ele, e os tubos que viram tinta são os dias que teriam avisado.",
  inspiration: "Tudo é luz clara e calma, e só o que está abaixo do limite vira tinta escura, então o olho vai direto pro que pede atenção.",
  sketches: [
    "Caixa translúcida que você abre pra ver o resultado do dia brilhando dentro: perdeu porque abrir pra ver esconde a informação e é cena bonita sem tarefa.",
    "Pílulas de vidro que acendem ao marcar a dose tomada: perdeu porque é um checkbox com enfeite e repete o gesto de segurar dos Passos de ontem.",
  ],
  source: {
    title: "Healthcare App, Patient Dashboard & Healthtech Branding",
    url: "https://www.behance.net/gallery/257937121/Healthcare-App-Patient-Dashboard-Healthtech-Branding",
    studio: "Dtail Studio",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-02-healthcare-app-patient-dashboard-healtht/ref-1.jpg",
      "lab/.refs/2026-12-02-healthcare-app-patient-dashboard-healtht/ref-2.jpg",
      "lab/.refs/2026-12-02-healthcare-app-patient-dashboard-healtht/ref-3.jpg",
    ],
  },
  catalogo: {
    nome: "alert-wire-tag",
    titulo: "Fio de alerta",
    descricao: "Limite de aviso arrastado sobre o histórico: um fio cruza tubos de luz e os dias que não chegam nele viram tinta.",
    tags: ["alerta", "limite", "estoque", "gráfico", "arrastar", "threshold"],
    familia: "controles",
    quando: "Configurar o aviso de estoque, saldo ou meta mínima vendo quantos dias recentes teriam disparado.",
    evite: "Limites sem histórico pra comparar (use um campo numérico) ou séries com mais de quinze pontos.",
  },
};

const DAYS = [82, 70, 54, 38, 27, 64, 91, 76, 58, 43, 31, 68];
const STEP = 5;
const MIN = 10;
const MAX = 90;
const H = 208;
const mix = (c: string, p: number, to: string) => `color-mix(in oklab, var(${c}) ${p}%, ${to})`;
const LIGHT = `linear-gradient(0deg, var(--warm), ${mix("--warm", 62, "white")} 38%, ${mix("--sky", 58, "white")} 62%, ${mix("--sky", 92, "white")})`;
const GLASS = `inset 0 0 0 1px ${mix("--casa-fg", 11, "transparent")}, inset 0 8px 10px -8px ${mix("--casa-fg", 26, "transparent")}`;
const METAL = `radial-gradient(circle at 34% 28%, white, ${mix("--casa-fg-3", 45, "white")} 34%, ${mix("--casa-fg-3", 80, "black")} 78%, ${mix("--casa-fg-3", 60, "white")})`;
const yOf = (v: number) => H * (1 - v / 100);

function Tube({ v, low }: { v: number; low: boolean }) {
  return (
    <div className="relative h-full min-w-0 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--casa-fg)_5%,transparent)]">
      <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-full" style={{ height: `${v}%` }}>
        <span className="absolute inset-x-0 bottom-0" style={{ height: H, background: LIGHT }} />
        <span className={`absolute inset-0 bg-casa-fg transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] ${low ? "opacity-100" : "opacity-0"}`} />
      </div>
      <span className="absolute inset-0 rounded-full" style={{ boxShadow: GLASS }} />
      <span className="absolute bottom-3 left-[18%] top-3 w-[14%] rounded-full bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,white_55%,transparent)_20%,transparent_75%)]" />
    </div>
  );
}

export default function Fio({ core = false }: { /** Só o núcleo: os tubos e o fio, sem o número nem a legenda. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [limit, setLimit] = React.useState(45);
  const y = useSpring(yOf(45), { stiffness: 520, damping: 34 });
  const pull = useMotionValue(0);
  const bow = useSpring(pull, { stiffness: 420, damping: 9 });
  const d = useTransform(bow, (b) => `M0 20 Q50 ${20 + b * 2} 100 20`);
  const drag = React.useRef<{ y: number; from: number; lastY: number; lastT: number } | null>(null);

  const go = (raw: number) => {
    const v = Math.max(MIN, Math.min(MAX, Math.round(raw / STEP) * STEP));
    if (v !== limit) navigator.vibrate?.(4);
    setLimit(v);
    if (reduce) y.jump(yOf(v));
    else y.set(yOf(v));
  };
  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, from: limit, lastY: e.clientY, lastT: e.timeStamp };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const speed = ((e.clientY - g.lastY) / Math.max(1, e.timeStamp - g.lastT)) * 16;
    g.lastY = e.clientY;
    g.lastT = e.timeStamp;
    if (!reduce) pull.set(Math.max(-9, Math.min(9, -speed)));
    go(g.from - ((e.clientY - g.y) / H) * 100);
  };
  const onUp = () => {
    drag.current = null;
    pull.set(0);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const to: Record<string, number> = { ArrowUp: limit + STEP, ArrowRight: limit + STEP, ArrowDown: limit - STEP, ArrowLeft: limit - STEP, Home: MIN, End: MAX };
    if (!(e.key in to)) return;
    e.preventDefault();
    go(to[e.key]);
  };
  const low = DAYS.filter((v) => v < limit).length;
  const days = low === 1 ? "1 dia" : `${low} dias`;

  return (
    <div className={`flex w-full flex-col justify-center [--sky:var(--chart-2)] [--warm:var(--chart-5)] dark:[--sky:var(--chart-1)] dark:[--warm:var(--chart-3)] ${core ? "h-full" : "rounded-tile bg-casa-tile px-5 py-8"}`}>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Limite do aviso de estoque"
        aria-orientation="vertical"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={limit}
        aria-valuetext={`${limit} peças, ${days} abaixo`}
        data-lab-target=""
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={onKey}
        className="relative w-full cursor-grab touch-none select-none rounded-control outline-none active:cursor-grabbing focus-visible:[box-shadow:var(--focus)]"
        style={{ height: H }}
      >
        <div aria-hidden className="absolute inset-y-0 left-3 right-3 flex gap-[5px]">
          {DAYS.map((v, i) => <Tube key={i} v={v} low={v < limit} />)}
        </div>
        <motion.div aria-hidden style={{ y }} className="absolute inset-x-0 top-0 h-0">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-2 -top-5 h-10 w-[calc(100%-16px)] overflow-visible">
            <motion.path d={d} transform="translate(0 2.5)" fill="none" vectorEffect="non-scaling-stroke" className="stroke-[color-mix(in_oklab,black_26%,transparent)]" strokeWidth={2} />
            <motion.path d={d} fill="none" vectorEffect="non-scaling-stroke" className="stroke-casa-fg" strokeWidth={1.5} />
          </svg>
          {["-left-1", "-right-1"].map((side) => (
            <span key={side} className={`absolute -top-3 size-6 rounded-full [box-shadow:0_1px_2px_color-mix(in_oklab,black_40%,transparent),0_4px_8px_color-mix(in_oklab,black_22%,transparent)] ${side}`} style={{ background: METAL }} />
          ))}
          {!core && (
            <span aria-live="polite" className="absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full bg-casa-fg py-1 pl-2 pr-3 text-[15px] font-semibold leading-none tracking-[-0.02em] text-casa-bg [box-shadow:0_1px_1px_color-mix(in_oklab,black_30%,transparent),0_6px_14px_-4px_color-mix(in_oklab,black_35%,transparent)] [font-variant-numeric:tabular-nums]">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4" />
              </svg>
              {limit}
            </span>
          )}
        </motion.div>
      </div>
    </div>
  );
}
