/*
 * DINAMÔMETRO: an advance request as a spring scale. Pull the hook down and the
 * spring stretches over an enamel scale; the needle crosses into the red band
 * when the advance would leave too little of the limit, and the side reads what
 * changes (the free limit after) before anyone confirms.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useIdle } from "../hooks";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-11-30-dinamometro",
  date: "2026-11-30",
  title: "Dinamômetro de adiantamento",
  label: "ADIANTAMENTO",
  hint: "pull the hook down · arrows work too",
  hintTouch: "puxe o gancho pra baixo",
  formula: "a = round(Δy / 200 · 7000 / 250) · 250 · free = 7000 − a · risk a > 0.8·7000 · release k 260 c 9",
  rules: [
    "one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state",
    "tactile-object", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion",
    "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf",
  ],
  status: "candidate",
  tags: { input: "drag", family: "material", intensity: "medium", response: "inertia" },
  rationale: "componente do dia a partir de Hyperstable (behance/ui-ux): o que muda e onde está o risco aparecem antes de confirmar. dia par: objeto físico (balança de mola com mostrador esmaltado), verde só no ponteiro e vermelho só na faixa de risco. input drag vertical porque os componentes em avaliação de hoje já usam pointer.",
  kind: "component",
  inspiration: "Numa ação financeira de peso, a pessoa vê o resultado final e onde mora o risco antes de confirmar, sem um muro de números.",
  sketches: [
    "Balança de dois pratos, garantia de um lado e dívida do outro: perdeu porque pede dois valores e dois gestos, e a inclinação não diz quanto sobra.",
    "Ampulheta que esvazia o limite conforme o pedido cresce: perdeu porque areia caindo lê como tempo, não como dinheiro, e o vidro repete o Frasco de prioridade.",
  ],
  source: {
    title: "Hyperstable – Blockchain financial system",
    url: "https://www.behance.net/gallery/258003737/Hyperstable-Blockchain-financial-system",
    studio: "Arthur Galustyan",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-11-30-hyperstable-blockchain-financial-system-/ref-1.png",
      "lab/.refs/2026-11-30-hyperstable-blockchain-financial-system-/ref-2.png",
      "lab/.refs/2026-11-30-hyperstable-blockchain-financial-system-/ref-3.jpg",
    ],
  },
  catalogo: {
    nome: "spring-scale",
    titulo: "Dinamômetro de valor",
    descricao: "Pedido de valor contra um limite como uma balança de mola: puxar o gancho estica a mola, e o lado mostra quanto do limite sobra antes de confirmar.",
    tags: ["limite", "adiantamento", "crédito", "valor", "risco", "slider"],
    familia: "controles",
    quando: "Escolher quanto pedir de um limite (adiantamento, saque, crédito) mostrando o que sobra e quando fica arriscado.",
    evite: "Valores sem teto ou sem risco, onde um campo de número resolve.",
  },
};

const LIMIT = 7000;
const STEP = 250;
const TRAVEL = 188; // px of hook travel for the whole limit
const RISK = 0.8;
const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, var(${c}) ${p}%, ${to})`;
const clampA = (v: number) => Math.max(0, Math.min(LIMIT, Math.round(v / STEP) * STEP));
const ENAMEL = `linear-gradient(180deg, ${mix("--casa-fg", 94, "var(--casa-tile)")}, ${mix("--casa-fg", 84, "var(--casa-tile)")})`;
const BODY = `inset 0 1px 0 ${mix("--casa-fg", 50)}, inset 0 -2px 6px ${mix("--casa-bg", 25)}, 0 0 0 1px ${mix("--casa-bg", 40)}, 0 2px 3px ${mix("--casa-bg", 60)}, 0 22px 34px -18px ${mix("--casa-bg", 95)}`;
const MARKS = [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000];

export default function Dinamometro({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const scale = React.useRef<HTMLDivElement>(null);
  const [a, setA] = React.useState(2500);
  const y = useMotionValue((2500 / LIMIT) * TRAVEL);
  const stretch = useTransform(y, (v) => 0.35 + (v / TRAVEL) * 0.65);
  const hook = useTransform(y, (v) => v * 0.2);
  const drag = React.useRef<{ y: number; a: number } | null>(null);
  const risky = a > RISK * LIMIT;
  const ink = risky ? "--destructive" : "--chart-2";

  const settle = (next: number, fling = 0) => {
    const v = clampA(next);
    if (v !== a && (v === 0 || v === LIMIT || (v > RISK * LIMIT) !== risky)) navigator.vibrate?.(8);
    setA(v);
    const to = (v / LIMIT) * TRAVEL;
    if (reduce) y.jump(to);
    else animate(y, to, { type: "spring", stiffness: 260, damping: 9, velocity: fling });
  };
  const poke = useIdle(scale, () => settle(a >= 5500 ? 1500 : a + 2000), 2600);

  const free = LIMIT - a;
  const note = a === 0 ? "nada pedido ainda" : risky ? "sobra pouco pro resto do mês" : "folga confortável";

  return (
    <div className="relative isolate flex h-full min-h-[380px] w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-tile bg-casa-tile px-6 py-6">
      <div
        ref={scale}
        role="slider"
        tabIndex={0}
        data-lab-target
        aria-label="Valor do adiantamento"
        aria-valuemin={0}
        aria-valuemax={LIMIT}
        aria-valuenow={a}
        aria-valuetext={`${brl(a)}, sobram ${brl(free)} do limite`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          poke();
          y.stop();
          drag.current = { y: e.clientY, a };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          poke();
          const raw = d.a + ((e.clientY - d.y) / TRAVEL) * LIMIT;
          const v = clampA(raw);
          if (v !== a) setA(v);
          y.set(Math.max(-8, Math.min(TRAVEL + 8, (raw / LIMIT) * TRAVEL)));
        }}
        onPointerUp={() => {
          if (!drag.current) return;
          drag.current = null;
          settle(a, y.getVelocity());
        }}
        onPointerCancel={() => {
          drag.current = null;
          settle(a);
        }}
        onKeyDown={(e) => {
          const keys: Record<string, number> = { ArrowDown: a + STEP, ArrowRight: a + STEP, ArrowUp: a - STEP, ArrowLeft: a - STEP, PageDown: a + 1000, PageUp: a - 1000, Home: 0, End: LIMIT };
          if (!(e.key in keys)) return;
          e.preventDefault();
          poke();
          settle(keys[e.key]);
        }}
        className="relative h-[340px] w-[148px] shrink-0 cursor-ns-resize touch-none select-none rounded-[22px] outline-none focus-visible:[box-shadow:var(--focus)]"
      >
        {/* top ring the scale hangs from */}
        <span className="absolute left-1/2 top-0 size-6 -translate-x-1/2 rounded-full [box-shadow:inset_0_0_0_3px_color-mix(in_srgb,var(--casa-fg)_55%,var(--casa-bg)),0_1px_2px_color-mix(in_srgb,var(--casa-bg)_80%,transparent)]" />
        {/* enamel plate */}
        <div style={{ background: ENAMEL, boxShadow: BODY }} className="absolute inset-x-0 bottom-[86px] top-5 overflow-hidden rounded-[18px]">
          <div style={{ background: mix("--destructive", 22), top: 22 + RISK * TRAVEL, height: (1 - RISK) * TRAVEL + 8 }} className="absolute inset-x-0" />
          {MARKS.map((m) => (
            <div key={m} style={{ top: 22 + (m / LIMIT) * TRAVEL }} className="absolute left-0 right-0 flex items-center">
              <span className="h-px w-3 bg-casa-bg opacity-60" />
              <span className="ml-auto mr-3 -translate-y-px font-casa-mono text-[12px] leading-none text-casa-bg opacity-75">{m ? `${m / 1000} mil` : "0"}</span>
            </div>
          ))}
          {/* the slot, the spring inside it, and the needle on the rod */}
          <div className="absolute bottom-2 left-1/2 top-3 w-2.5 -translate-x-1/2 rounded-full [background:color-mix(in_srgb,var(--casa-bg)_70%,var(--casa-tile-2))] [box-shadow:inset_0_2px_3px_color-mix(in_srgb,var(--casa-bg)_80%,transparent)]" />
          <motion.svg aria-hidden style={{ scaleY: stretch }} viewBox="0 0 14 120" preserveAspectRatio="none" className="absolute left-1/2 top-3 h-[180px] w-3.5 -translate-x-1/2 origin-top">
            <path d={`M7 0 ${Array.from({ length: 14 }, (_, i) => `L${i % 2 ? 1 : 13} ${6 + i * 8}`).join(" ")} L7 120`} fill="none" stroke="var(--casa-fg)" strokeOpacity="0.7" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
          </motion.svg>
          <motion.div style={{ y }} className="absolute inset-x-0 top-[22px]">
            <span style={{ background: `var(${ink})`, boxShadow: `0 0 12px ${mix(ink, 70)}` }} className="absolute left-3 right-[62px] h-[3px] -translate-y-1/2 rounded-full transition-[background-color,box-shadow] duration-[var(--dur-base)]" />
            <span className="absolute left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full [background:radial-gradient(circle_at_35%_30%,var(--casa-fg),color-mix(in_srgb,var(--casa-fg)_40%,var(--casa-bg)))]" />
          </motion.div>
        </div>
        {/* the hook rides the rod below the plate */}
        <motion.div style={{ y: hook }} className="absolute bottom-[40px] left-1/2 -ml-[14px] h-[46px] w-7">
          <span className="absolute left-1/2 top-0 h-3 w-[3px] -translate-x-1/2 bg-casa-fg opacity-70" />
          <span style={{ borderColor: `var(${ink})` }} className="absolute left-0.5 top-2.5 h-7 w-6 rounded-b-full border-[3.5px] border-t-0 transition-[border-color] duration-[var(--dur-base)]" />
        </motion.div>
      </div>

      {!core && (
        <div aria-hidden className="w-full max-w-[250px]">
          <span className="text-[13px] text-casa-fg-3">Adiantamento</span>
          <div className="mt-1 whitespace-nowrap text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-casa-fg">{brl(a)}</div>
          <div className="mt-5 flex items-baseline justify-between text-[13px] text-casa-fg-2">
            <span>Limite livre depois</span>
            <span style={{ color: risky ? "var(--destructive)" : undefined }} className="tabular-nums text-casa-fg">{brl(free)}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-casa-tile-2">
            <motion.div animate={{ scaleX: free / LIMIT }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 }} style={{ background: `var(${ink})` }} className="h-full origin-left rounded-full" />
          </div>
          <div style={{ color: risky ? "var(--destructive)" : undefined }} className="mt-2 text-[13px] text-casa-fg-3">{note}</div>
        </div>
      )}
    </div>
  );
}
