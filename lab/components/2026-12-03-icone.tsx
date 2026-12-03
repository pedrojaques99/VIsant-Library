/*
 * ÍCONE: pick the icon a project wears. Every glyph waits in line weight; the one
 * you press fills with ink from the exact point your finger landed, and the one
 * it replaces drains back to line. No highlight box, no check mark: the state is
 * the icon's own variant, line or solid, so the grid stays calm and the choice is
 * still obvious from across the room.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-12-03-icone",
  date: "2026-12-03",
  title: "Ícone do projeto",
  label: "ICONE",
  hint: "press an icon to fill it",
  hintTouch: "toque num ícone",
  formula: "clip r: 0 → 20 from (x, y) of the press (k 300 c 30) · previous r → 0 · state = fill, never a box",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-press", "mobile-perf"],
  status: "candidate",
  tags: { input: "press", family: "ink-print", intensity: "subtle", response: "spring" },
  rationale: "componente do dia a partir de Core Icons (behance/ui-ux): o mesmo glifo em traço e em sólido, e o estado é a variante. dia ímpar: interface plana, só glifo, ritmo de grade e a tinta entrando. exploração: ink-print 0/1; press porque a interação de hoje é scroll e a revisão também.",
  kind: "component",
  inspiration: "Um sistema de ícones em que cada glifo existe em traço e em sólido, numerado numa grade quieta, então a diferença entre as variantes é toda a informação.",
  sketches: [
    "Um quadrado de dois eixos (canto redondo ↔ reto, traço ↔ sólido) arrastado com o dedo pra escolher o estilo do pacote de ícones: perdeu porque é brinquedo de configuração que ninguém mexe duas vezes.",
    "Uma tira de espécimes numerados que rola pra buscar um ícone: perdeu porque repete o scroll da interação de hoje e do Fuso.",
  ],
  source: {
    title: "Core Icons",
    url: "https://www.behance.net/gallery/255128217/Core-Icons",
    studio: "Igor Sokoltsov",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-03-core-icons-igor-sokoltsov/ref-1.png",
      "lab/.refs/2026-12-03-core-icons-igor-sokoltsov/ref-2.png",
      "lab/.refs/2026-12-03-core-icons-igor-sokoltsov/ref-3.png",
    ],
  },
  catalogo: {
    nome: "icon-fill-picker",
    titulo: "Ícone do projeto",
    descricao: "Grade de ícones em traço em que o escolhido se enche de tinta a partir do ponto do toque e o anterior volta a ser traço.",
    tags: ["ícone", "escolher", "projeto", "espaço", "personalizar", "picker"],
    familia: "controles",
    quando: "Escolher o ícone de um projeto, pasta, espaço ou categoria entre seis a doze opções.",
    evite: "Bibliotecas grandes de ícones que precisam de busca, ou escolhas que não têm forma visual.",
  },
};

const ICONS = [
  ["Pasta", "M3 7.5A1.5 1.5 0 0 1 4.5 6h4.2l2 2.2h8.8A1.5 1.5 0 0 1 21 9.7v8.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z"],
  ["Coração", "M12 19.5s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 6.9a4.2 4.2 0 0 1 7.5 2.5c0 5.5-7.5 10.1-7.5 10.1Z"],
  ["Estrela", "M12 3.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.9l-5.25 2.8 1-5.85L3.5 9.7l5.9-.9Z"],
  ["Raio", "M13.5 2.5 5 13.5h6.2l-1.2 8 8.5-11h-6.2Z"],
  ["Marcador", "M6.5 4.5A1 1 0 0 1 7.5 3.5h9a1 1 0 0 1 1 1v16L12 16.5l-5.5 4Z"],
  ["Conversa", "M5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5v-9A1.5 1.5 0 0 1 5.5 4Z"],
  ["Casa", "M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6h-6v6H4.5a1 1 0 0 1-1-1Z"],
  ["Gota", "M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3Z"],
] as const;
const N = ICONS.length;
const INK = "color-mix(in oklab, var(--chart-1) 78%, var(--casa-fg))";

function Glyph({ d, on, at, size, reduce }: { d: string; on: boolean; at: [number, number]; size: number; reduce: boolean | null }) {
  const id = React.useId();
  const s = useSpring(on ? 22 : 0, { stiffness: 300, damping: 30 });
  const r = useTransform(s, (v) => Math.max(0, v));
  React.useEffect(() => (reduce ? s.jump(on ? 22 : 0) : s.set(on ? 22 : 0)), [on, reduce, s]);
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="overflow-visible">
      <clipPath id={id}>
        <motion.circle cx={at[0]} cy={at[1]} style={{ r }} />
      </clipPath>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round" className="text-casa-fg" />
      <path d={d} fill={INK} stroke={INK} strokeWidth={1.7} strokeLinejoin="round" clipPath={`url(#${id})`} />
    </svg>
  );
}

export default function Component({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [sel, setSel] = React.useState(2);
  const [at, setAt] = React.useState<[number, number][]>(() => ICONS.map(() => [12, 12]));
  const btns = React.useRef<(HTMLButtonElement | null)[]>([]);

  const pick = (i: number, p: [number, number] = [12, 12]) => {
    setAt((a) => a.map((v, j) => (j === i ? p : v)));
    if (i !== sel) navigator.vibrate?.(6);
    setSel(i);
  };
  const onDown = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const svg = e.currentTarget.querySelector("svg")!.getBoundingClientRect();
    const k = 24 / svg.width;
    pick(i, [Math.max(0, Math.min(24, (e.clientX - svg.left) * k)), Math.max(0, Math.min(24, (e.clientY - svg.top) * k))]);
  };
  const onKey = (i: number) => (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key];
    if (!d) return;
    e.preventDefault();
    const j = (i + d + N) % N;
    pick(j);
    btns.current[j]?.focus();
  };

  return (
    <div className={`flex h-full w-full flex-col justify-center ${core ? "px-2" : "gap-5 rounded-tile bg-casa-tile p-5"}`}>
      {!core && (
        <div className="flex items-center gap-3.5">
          <motion.span key={sel} initial={reduce ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 24 }} className="grid size-12 place-items-center rounded-[14px] bg-casa-bg">
            <Glyph d={ICONS[sel][1]} on at={[12, 12]} size={26} reduce />
          </motion.span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[17px] font-medium leading-tight tracking-[-0.02em] text-casa-fg">Campanha de verão</span>
            <span className="mt-0.5 text-[13px] text-casa-fg-2">Ícone do projeto · {ICONS[sel][0]}</span>
          </span>
        </div>
      )}
      <div role="radiogroup" aria-label="Ícone do projeto" className={`grid grid-cols-4 ${core ? "gap-x-2 gap-y-6" : "gap-2"}`}>
        {ICONS.map(([name, d], i) => (
          <button
            key={name}
            ref={(el) => void (btns.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={sel === i}
            aria-label={name}
            tabIndex={sel === i ? 0 : -1}
            {...(i === 0 ? { "data-lab-target": "" } : {})}
            onPointerDown={onDown(i)}
            onClick={(e) => e.detail === 0 && pick(i)}
            onKeyDown={onKey(i)}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative grid touch-none select-none place-items-center [-webkit-touch-callout:none] outline-none transition-transform duration-[var(--dur-press)] ease-[var(--ease-out)] [-webkit-tap-highlight-color:transparent] focus-visible:[box-shadow:var(--focus)] active:scale-[0.92] ${core ? "h-16 rounded-[14px]" : "aspect-square rounded-[14px] bg-casa-bg"}`}
          >
            {!core && (
              <span aria-hidden className={`absolute left-2 top-1.5 font-casa-mono text-[12px] transition-colors duration-[var(--dur-base)] ${sel === i ? "text-casa-fg" : "text-casa-fg-3"}`}>
                {String(i + 1).padStart(2, "0")}
              </span>
            )}
            <Glyph d={d} on={sel === i} at={at[i]} size={core ? 36 : 28} reduce={reduce} />
          </button>
        ))}
      </div>
    </div>
  );
}
