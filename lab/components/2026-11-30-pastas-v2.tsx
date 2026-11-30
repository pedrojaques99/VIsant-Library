/*
 * PASTAS v2: section tabs as hanging folders in a drawer, now cut as one soft
 * shape each. The tab grows out of the folder through a rounded fillet instead
 * of a square seam, and the stack breathes: taller gaps, bigger tabs, one number
 * and one line inside the open folder.
 *
 * One position p runs the stack: folder k rests while k ≤ p and drops by the
 * free height as p passes it. Release snaps p to the nearest folder on a spring.
 * A tap on a tab picks it; a tablist, so arrows, Home and End work.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-11-30-pastas-v2",
  date: "2026-11-30",
  title: "Pastas v2",
  label: "FILES",
  hint: "drag through the folders · arrows work too",
  hintTouch: "arraste pelas pastas",
  formula: "p = p₀ − Δy / 40 · drop = clamp(k − p, 0, 1) · fillet r 14 · snap round(p) · k 380 c 34",
  rules: ["one-metaphor", "mono-labels", "formula", "born-in-best-state", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "material", intensity: "subtle", response: "snap" },
  rationale: "revisão de 2026-11-07-pastas (aprovada) a pedido do dono: mais respiro e emenda arredondada. mantém o estilo físico da original.",
  revisionOf: "2026-11-07-pastas",
  revisionNote: "“mais respiro” = abas maiores com texto de 13px, mais espaço entre as pastas e só um número e uma linha na aberta; “emenda mais arredondada e suave” = cada pasta vira um único contorno, com a aba saindo do corpo por uma curva côncava em vez do canto reto de duas caixas coladas.",
  source: {
    title: "Mosby’s Files",
    url: "https://www.behance.net/gallery/257301831/Mosbys-Files",
    studio: "tubik studio",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-11-07-mosby-s-files/ref-1.png",
      "lab/.refs/2026-11-07-mosby-s-files/ref-2.png",
      "lab/.refs/2026-11-07-mosby-s-files/ref-3.png",
    ],
  },
  inspiration: "A navegação vira objeto: cada seção é uma pasta física com aba, e escolher uma é tirá-la da pilha, não clicar num menu.",
  sketches: [
    "abas de pasta que você aperta pra abrir: pressionar tem 0 de 3 aprovados e uma aba que só troca é um tabs comum com fantasia",
    "dossiê que você rola e as folhas descolam uma a uma: rolar já é do Leitor de fuso e da LOUVER, e folha descolando pede textura de papel que vira slop",
  ],
  catalogo: {
    nome: "folder-stack",
    titulo: "Pastas suspensas",
    descricao: "Abas de seção como pastas suspensas num arquivo, cada uma num contorno só, com a aba saindo do corpo por uma curva suave; arrastar folheia a pilha.",
    tags: ["abas", "tabs", "seções", "pasta", "arquivo", "navegação"],
    familia: "controles",
    quando: "Trocar entre três a cinco seções de um projeto ou cliente, mostrando um número-chave de cada uma.",
    evite: "Mais de cinco seções ou nomes longos, que não cabem na aba.",
  },
};

const FOLDERS = [
  { tab: "Briefing", line: "Site novo, lançamento em março.", n: "6", unit: "páginas" },
  { tab: "Refs", line: "Moodboard aprovado.", n: "24", unit: "imagens" },
  { tab: "Entregas", line: "Faltam 4 páginas.", n: "2/6", unit: "prontas" },
  { tab: "Contrato", line: "Segunda parcela na entrega.", n: "50%", unit: "pago" },
];
const N = FOLDERS.length;
const GAP = 44; // px between folder tops
const TH = 36; // tab height
const PITCH = 40; // px of drag per folder
const START = 2;
const SNAP = { type: "spring", stiffness: 380, damping: 34 } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, var(${c}) ${p}%, ${to})`;

/** One outline: body corners r, tab corners t, and a concave fillet f where tab meets body. */
function outline(W: number, H: number, a: number, tw: number) {
  const [r, t, f] = [18, 12, 14];
  const b = a + tw;
  const left = a < 1;
  const right = b > W - 1;
  let d = left ? `M0 ${H - r} L0 ${t} Q0 0 ${t} 0` : `M0 ${H - r} L0 ${TH + r} Q0 ${TH} ${r} ${TH} L${a - f} ${TH} Q${a} ${TH} ${a + 2} ${TH - f} L${a + 4} ${t} Q${a + 6} 0 ${a + 6 + t} 0`;
  d += right ? ` L${W - t} 0 Q${W} 0 ${W} ${t}` : ` L${b - 6 - t} 0 Q${b - 6} 0 ${b - 4} ${t} L${b - 2} ${TH - f} Q${b} ${TH} ${b + f} ${TH} L${W - r} ${TH} Q${W} ${TH} ${W} ${TH + r}`;
  return `${d} L${W} ${H - r} Q${W} ${H} ${W - r} ${H} L${r} ${H} Q0 ${H} 0 ${H - r} Z`;
}

function Folder({ k, p, drop, on, w, h, onPick }: { k: number; p: MotionValue<number>; drop: number; on: boolean; w: number; h: number; onPick: (k: number) => void }) {
  const tw = Math.round(w * 0.27);
  const a = Math.round((k * (w - tw)) / (N - 1));
  const y = useTransform(p, (v) => k * GAP + clamp(k - v, 0, 1) * drop);
  return (
    <motion.div style={{ y, zIndex: k }} className="absolute inset-x-0 top-0 h-full">
      <svg aria-hidden width={w} height={h} className="absolute inset-0 overflow-visible [filter:drop-shadow(0_-6px_14px_color-mix(in_srgb,var(--casa-bg)_55%,transparent))]">
        <path
          d={outline(w, h, a, tw)}
          fill={on ? mix("--casa-fg", 9, "var(--casa-tile-2)") : mix("--casa-tile-2", 70, "var(--casa-tile)")}
          stroke={mix("--casa-fg", on ? 16 : 9)}
          className="transition-[fill] duration-[var(--dur-base)]"
        />
      </svg>
      <button
        type="button"
        role="tab"
        id={`pastas2-tab-${k}`}
        aria-selected={on}
        aria-controls="pastas2-panel"
        tabIndex={on ? 0 : -1}
        data-k={k}
        onClick={() => onPick(k)}
        style={{ left: a, width: tw, height: TH }}
        className={`absolute top-0 truncate rounded-t-[12px] px-2 text-center text-[13px] font-medium outline-none transition-colors duration-[var(--dur-base)] focus-visible:[box-shadow:var(--focus)] ${on ? "text-casa-fg" : "text-casa-fg-3"}`}
      >
        {FOLDERS[k].tab}
      </button>
    </motion.div>
  );
}

export default function PastasV2({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = React.useState({ w: 320, h: 300 });
  const [i, setI] = React.useState(START);
  const p = useMotionValue(START);
  const drag = React.useRef<{ y: number; p: number; moved: boolean } | null>(null);
  const drop = Math.max(0, h - N * GAP - 12);
  const f = FOLDERS[i];

  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const settle = (n: number) => {
    const k = clamp(Math.round(n), 0, N - 1);
    setI(k);
    if (reduce) p.jump(k);
    else animate(p, k, SNAP);
    return k;
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 4) d.moved = true;
    if (!d.moved) return;
    const v = clamp(d.p - dy / PITCH, -0.3, N - 0.7);
    const k = clamp(Math.round(v), 0, N - 1);
    if (reduce) p.jump(k);
    else p.set(v);
    setI(k);
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) return void settle(p.get());
    const t = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-k]");
    settle(t ? Number(t.dataset.k) : p.get());
  };
  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: N - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const k = settle(map[e.key]);
    list.current?.querySelector<HTMLElement>(`[data-k="${k}"]`)?.focus();
  };

  return (
    <div className="flex h-full w-full items-center justify-center rounded-tile bg-casa-tile px-5 py-6">
      <div
        ref={box}
        data-lab-target
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          p.stop();
          drag.current = { y: e.clientY, p: p.get(), moved: false };
        }}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className="relative h-[300px] w-full max-w-[400px] cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing"
      >
        <div ref={list} role="tablist" aria-label="Seções do projeto" onKeyDown={onKey} className="absolute inset-0">
          {FOLDERS.map((_, k) => (
            <Folder key={k} k={k} p={p} drop={drop} on={k === i} w={w} h={h} onPick={settle} />
          ))}
        </div>
        {!core && (
          <motion.div
            key={i}
            id="pastas2-panel"
            role="tabpanel"
            aria-labelledby={`pastas2-tab-${i}`}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            style={{ top: i * GAP + TH + 26 }}
            className="pointer-events-none absolute inset-x-6 z-10 flex flex-col gap-2.5"
          >
            <div className="flex items-baseline gap-2">
              <span className="text-[48px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-casa-fg">{f.n}</span>
              <span className="text-[14px] text-casa-fg-2">{f.unit}</span>
            </div>
            <span className="text-[14px] text-casa-fg-2">{f.line}</span>
          </motion.div>
        )}
      </div>
      <span className="sr-only" aria-live="polite">{`${f.tab}: ${f.n} ${f.unit}. ${f.line}`}</span>
    </div>
  );
}
