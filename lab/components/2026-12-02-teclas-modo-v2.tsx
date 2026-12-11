/*
 * MODE v2: the same bank of latching push keys, but now each mode brings its own
 * light. Latching a key floods the panel with that mode's colour from the key
 * outward: the cap, the trace and the resting keys all take the tint, so the
 * theme itself says which mode is on.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-02-teclas-modo-v2",
  date: "2026-12-02",
  title: "Teclas de modo v2",
  label: "MODO",
  hint: "press a key · arrows work too",
  hintTouch: "toque numa tecla",
  formula: "latch y = 6 · k 700 · c 32 · pop k 520 · c 13 · tinta = mix(modo, 9%) · fill = reserva / 100",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-press", "mobile-perf"],
  status: "candidate",
  tags: { input: "press", family: "mechanical", intensity: "subtle", response: "spring" },
  rationale: "revisão de 2026-11-06-teclas-modo a partir do comentário do dono; mantém as teclas físicas e o gesto da peça aprovada",
  revisionOf: "2026-11-06-teclas-modo",
  revisionNote: "Mudar o tema levemente conforme a opção = cada modo tem a própria cor e, ao travar a tecla, essa cor se espalha a partir dela e tinge de leve o painel, o traço e as outras teclas.",
  source: {
    title: "Solithic - Energy SaaS Dashboard & UX UI Design",
    url: "https://www.behance.net/gallery/230911983/Solithic-Energy-SaaS-Dashboard-UX-UI-Design",
    studio: "Rondesignlab",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-11-06-solithic-energy-saas-dashboard-ux-ui-des/ref-1.jpg",
      "lab/.refs/2026-11-06-solithic-energy-saas-dashboard-ux-ui-des/ref-2.jpg",
      "lab/.refs/2026-11-06-solithic-energy-saas-dashboard-ux-ui-des/ref-3.jpg",
    ],
  },
  inspiration: "Energia fica fácil de entender quando cada cartão mostra um número calmo e um único traço dizendo onde ele está em relação ao normal.",
  sketches: [
    "Trocar o fundo inteiro por um degradê forte por modo: perdeu porque o dono pediu levemente e o número perdia contraste.",
    "Um LED colorido em cada tecla: perdeu porque é enfeite na tecla e não muda o tema da peça.",
  ],
  catalogo: {
    nome: "mode-keys-tint",
    titulo: "Teclas de modo com tema",
    descricao: "Fileira de teclas que travam ao toque, em que cada modo tinge de leve o painel inteiro com a própria cor.",
    tags: ["modo", "teclas", "tema", "seletor", "cor", "energia"],
    familia: "controles",
    quando: "Escolher entre três a cinco modos que mudam o clima da tela (energia, foco, cena, ambiente).",
    evite: "Opções sem identidade própria (use um segmented control) ou mais de cinco modos.",
  },
};

const MODES = [
  { name: "Sol", reserve: 10, hours: 2, c: "var(--m-sun)" },
  { name: "Misto", reserve: 40, hours: 9, c: "var(--m-mix)" },
  { name: "Noite", reserve: 65, hours: 15, c: "var(--m-night)" },
  { name: "Backup", reserve: 95, hours: 22, c: "var(--m-backup)" },
];
const START = 1;
const NORMAL = MODES[START].reserve;
const LATCH = { type: "spring", stiffness: 700, damping: 32 } as const;
const POP = { type: "spring", stiffness: 520, damping: 13 } as const;
const VARS =
  "[--m-sun:var(--chart-4)] [--m-mix:var(--chart-2)] [--m-night:var(--chart-3)] [--m-backup:var(--chart-1)] dark:[--m-sun:var(--chart-3)] dark:[--m-mix:var(--chart-2)] dark:[--m-night:var(--chart-1)] dark:[--m-backup:var(--chart-5)]";
const tint = (p: number, to: string) => `color-mix(in oklab, var(--m) ${p}%, ${to})`;

function Key({ i, on, core, onPick }: { i: number; on: boolean; core: boolean; onPick: (i: number) => void }) {
  const reduce = useReducedMotion();
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      tabIndex={on ? 0 : -1}
      data-lab-target={i === 2 ? "" : undefined}
      data-key={i}
      onPointerDown={() => onPick(i)}
      onClick={() => onPick(i)}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative min-w-0 flex-1 cursor-pointer touch-none select-none rounded-control outline-none [-webkit-touch-callout:none] focus-visible:[box-shadow:var(--focus)] ${core ? "h-24" : "h-[72px]"}`}
    >
      {/* the skirt: the side of the key you only see while it is up */}
      <span aria-hidden className="absolute inset-x-0 bottom-0 top-2 rounded-control transition-colors duration-[var(--dur-slow)]" style={{ backgroundColor: tint(22, "color-mix(in oklab, var(--casa-tile-2) 78%, black)") }} />
      <motion.span
        initial={false}
        animate={{ y: on ? 6 : 0 }}
        transition={reduce ? { duration: 0 } : on ? LATCH : POP}
        className={`absolute inset-x-0 bottom-2 top-0 flex items-end overflow-hidden rounded-control py-2.5 ${core ? "px-2" : "px-3"} transition-colors duration-[var(--dur-slow)] ${on ? "text-black" : "text-casa-fg-2"}`}
        style={{
          backgroundColor: tint(core ? 18 : 9, "var(--casa-tile-2)"),
          boxShadow: `inset 0 1px 0 color-mix(in oklab, white ${on ? 40 : 14}%, transparent), inset 0 0 0 1px ${tint(14, "transparent")}`,
        }}
      >
        <span aria-hidden className={`absolute inset-0 transition-opacity duration-[var(--dur-base)] ${on ? "opacity-100" : "opacity-0"}`} style={{ background: `linear-gradient(180deg, ${tint(46, "white")}, ${tint(62, "white")})` }} />
        <span className={`relative truncate text-[13px] leading-none ${on ? "font-medium" : ""}`}>{MODES[i].name}</span>
      </motion.span>
    </button>
  );
}

export default function TeclasModoV2({ core = false }: { /** Só o núcleo: as teclas de modo, sem o percentual nem a barra de reserva. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [i, setI] = React.useState(START);
  const group = React.useRef<HTMLDivElement>(null);
  const reserve = useMotionValue(MODES[START].reserve);
  const shown = useTransform(reserve, (v) => Math.round(v));
  const fill = useTransform(reserve, (v) => v / 100);
  const m = MODES[i];

  React.useEffect(() => {
    const to = MODES[i].reserve;
    if (reduce) return void reserve.set(to);
    const c = animate(reserve, to, { type: "spring", stiffness: 260, damping: 30 });
    return () => c.stop();
  }, [i, reduce, reserve]);

  const pick = (n: number) => {
    if (n !== i) navigator.vibrate?.(6);
    setI(n);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: MODES.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(MODES.length - 1, map[e.key]));
    pick(n);
    group.current?.querySelector<HTMLElement>(`[data-key="${n}"]`)?.focus();
  };

  return (
    <div className={`relative isolate flex w-full flex-col ${VARS} ${core ? "h-full justify-center" : "gap-8 overflow-hidden rounded-tile bg-casa-tile p-5"}`} style={{ "--m": m.c } as React.CSSProperties}>
      {/* the flood: one wash per mode, born under its own key, only opacity and scale move */}
      {!core &&
        MODES.map((o, n) => (
          <motion.span
            key={o.name}
            aria-hidden
            initial={false}
            animate={{ opacity: n === i ? 1 : 0, scale: n === i || reduce ? 1 : 0.6 }}
            transition={reduce ? { duration: 0 } : { duration: 0.3, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 -z-10"
            style={{ transformOrigin: `${12.5 + n * 25}% 85%`, background: `radial-gradient(120% 130% at ${12.5 + n * 25}% 100%, color-mix(in oklab, ${o.c} 30%, transparent), color-mix(in oklab, ${o.c} 9%, transparent) 60%, color-mix(in oklab, ${o.c} 6%, transparent))` }}
          />
        ))}
      {!core && (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline gap-1.5">
            <motion.span className="text-[clamp(3rem,15vw,4.25rem)] font-medium leading-none tracking-[-0.04em] text-casa-fg [font-variant-numeric:tabular-nums]">{shown}</motion.span>
            <span className="text-[17px] text-casa-fg-2">%</span>
          </div>
          <span className="text-[13px] text-casa-fg-2">{`guardado pra queda de luz, cerca de ${m.hours} h`}</span>
          {/* the one trace: where the reserve sits, with a tick at the default */}
          <div className="relative mt-1 h-1.5 rounded-full bg-casa-line">
            <motion.div style={{ scaleX: fill, backgroundColor: tint(72, "var(--casa-fg)") }} className="absolute inset-0 origin-left rounded-full transition-colors duration-[var(--dur-slow)]" />
            <span aria-hidden className="absolute -top-1 h-3.5 w-px bg-casa-fg-2" style={{ left: `${NORMAL}%` }} />
          </div>
          <span className="sr-only" aria-live="polite">{`${m.name}: reserva de ${m.reserve}%, cerca de ${m.hours} horas`}</span>
        </div>
      )}
      <div ref={group} role="radiogroup" aria-label="Modo da bateria" onKeyDown={onKey} className="flex gap-2">
        {MODES.map((_, n) => (
          <Key key={n} i={n} on={n === i} core={core} onPick={pick} />
        ))}
      </div>
    </div>
  );
}
