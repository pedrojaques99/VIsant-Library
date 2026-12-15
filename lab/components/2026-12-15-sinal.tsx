/*
 * SINAL: a lead score you can read the reasons of. The number is big and calm;
 * under it, fifteen bars, one per signal, as tall as the signal weighs. The
 * signals that count in favour are lit, the ones against stay as quiet ink. Run
 * a finger or the pointer along the row and the bar under it rises and its
 * reason takes the line, so "why 77?" is answered without opening anything.
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { LabComponentMeta } from "../types";
import { useIdle } from "../hooks";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-15-sinal",
  date: "2026-12-15",
  title: "Sinal",
  label: "SINAL",
  hint: "move along the bars to read each signal",
  hintTouch: "arraste pelas barras pra ler cada sinal",
  formula: "i = ⌊x / (w/15)⌋ · nota = round(Σ peso a favor / Σ peso · 100) · barᵢ: y −10, k 520 c 28",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "componente do dia a partir de NeutronX, Dima Kurylenko (behance/ui-ux): um número calmo com o motivo de cada sinal. dia ímpar: interface plana, quem trabalha é o número grande, o ritmo das barras e a linha do motivo.",
  inspiration: "Um único número grande e calmo, e logo abaixo dele o motivo, em barras acesas e apagadas que dizem quantos sinais concordam, então a confiança vem de entender e não de decorar.",
  sketches: [
    "Saldo escondido em pontos que aparece enquanto você segura: perdeu porque repete a tarefa do vidro de privacidade já aprovado e não explica nada, só esconde.",
    "Medidor circular de concordância com ponteiro: perdeu porque é o gauge de biblioteca de sempre com outra cor e não mostra qual sinal pesa.",
  ],
  source: {
    title: "NeutronX · Crypto Wallet App & Web / UI/UX Case Study",
    url: "https://www.behance.net/gallery/259540725/NeutronX-Crypto-Wallet-App-Web-UIUX-Case-Study",
    studio: "Dima Kurylenko",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-15-neutronx-crypto-wallet-app-web-ui-ux-cas/ref-1.png",
      "lab/.refs/2026-12-15-neutronx-crypto-wallet-app-web-ui-ux-cas/ref-2.png",
      "lab/.refs/2026-12-15-neutronx-crypto-wallet-app-web-ui-ux-cas/ref-3.png",
    ],
  },
  catalogo: {
    nome: "signal-score",
    titulo: "Nota com os motivos",
    descricao: "Nota de lead (ou de risco, saúde, SEO) com uma barra por sinal: as acesas contam a favor, a altura é o peso, e passar o dedo lê o motivo de cada uma.",
    tags: ["score", "lead", "CRM", "explicação", "sinais", "nota"],
    familia: "conteudo",
    quando: "Ficha de lead, análise de risco ou saúde de conta em que a pessoa precisa confiar numa nota composta antes de agir.",
    evite: "Notas com mais de vinte fatores ou fatores contínuos, que pedem uma tabela com valores.",
  },
};

const SIG: [string, number, boolean][] = [
  ["Abriu a proposta 3 vezes", 3, true],
  ["Respondeu em menos de 2h", 3, true],
  ["Viu a página de preços", 2, true],
  ["Quem fala decide a compra", 3, true],
  ["Orçamento abaixo da média", 2, false],
  ["Veio por indicação", 3, true],
  ["Pediu um case do setor", 2, true],
  ["Sem resposta há 6 dias", 2, false],
  ["Agendou a segunda conversa", 3, true],
  ["Abre os e-mails", 1, true],
  ["Tem concorrente na mesa", 2, false],
  ["Quer começar em janeiro", 1, true],
  ["Já usa algo parecido", 1, false],
  ["Empresa de 40 pessoas", 2, true],
  ["Segue a marca", 1, true],
];
const N = SIG.length;
const total = SIG.reduce((a, s) => a + s[1], 0);
const SCORE = Math.round((SIG.reduce((a, s) => a + (s[2] ? s[1] : 0), 0) / total) * 100);
const FOR = SIG.filter((s) => s[2]).length;

export default function Sinal({ core = false }: { /** Só o núcleo: as barras e o gesto, sem a nota nem o motivo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState(0);
  const [on, setOn] = React.useState(false); // something is being read
  const pick = (x: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const i = Math.max(0, Math.min(N - 1, Math.floor(((x - r.left) / r.width) * N)));
    if (i !== at) navigator.vibrate?.(3);
    setAt(i);
    setOn(true);
  };
  const poke = useIdle(root, () => {
    setAt((i) => (i + 1) % N);
    setOn(true);
  }, 1800);
  const [label, w, pro] = SIG[at];
  const spring = reduce ? { duration: 0 } : ({ type: "spring", stiffness: 520, damping: 28 } as const);

  return (
    <div ref={root} className={`flex w-full flex-col justify-center [--sinal:var(--chart-2)] ${core ? "h-full px-4" : "gap-5 rounded-tile bg-casa-tile p-6"}`}>
      {!core && (
        <div className="flex items-end gap-3">
          <span className="text-[clamp(64px,18vw,88px)] font-semibold leading-[0.82] tracking-[-0.06em] text-casa-fg [font-variant-numeric:tabular-nums]">{SCORE}</span>
          <span className="pb-1 text-[14px] leading-snug text-casa-fg-2">
            <span className="block text-casa-fg">Lead quente</span>
            {FOR} de {N} sinais a favor
          </span>
        </div>
      )}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Sinais da nota"
        aria-valuemin={1}
        aria-valuemax={N}
        aria-valuenow={at + 1}
        aria-valuetext={`${label}, ${pro ? "a favor" : "contra"}, peso ${w}`}
        data-lab-target=""
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          poke();
          pick(e.clientX, e.currentTarget);
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          poke();
          pick(e.clientX, e.currentTarget);
        }}
        onKeyDown={(e) => {
          const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          poke();
          setOn(true);
          setAt((i) => Math.max(0, Math.min(N - 1, i + d)));
        }}
        className={`relative flex w-full cursor-crosshair touch-none select-none items-end gap-[5px] rounded-control outline-none focus-visible:[box-shadow:var(--focus)] ${core ? "h-[150px]" : "h-[112px]"}`}
      >
        {SIG.map(([name, wt, p], i) => (
          <motion.span
            key={name}
            aria-hidden
            className={`min-w-0 flex-1 origin-bottom rounded-full transition-colors duration-[var(--dur-base)] ${p ? "bg-[var(--sinal)]" : "bg-[color-mix(in_oklab,var(--casa-fg)_16%,transparent)]"}`}
            style={{ height: `${34 + wt * 22}%` }}
            animate={{ y: on && i === at ? -10 : 0, opacity: !on || i === at ? 1 : p ? 0.55 : 0.8 }}
            transition={spring}
          />
        ))}
      </div>
      {!core && (
        <div aria-live="polite" className="relative h-6 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={at}
              className="m-0 flex items-baseline justify-between gap-3 text-[15px] text-casa-fg"
              initial={reduce ? false : { y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: -18, opacity: 0, transition: { duration: 0.14 } }}
              transition={spring}
            >
              <span className="truncate">{label}</span>
              <span className={`shrink-0 font-medium [font-variant-numeric:tabular-nums] ${pro ? "text-[var(--sinal)]" : "text-casa-fg-3"}`}>{pro ? `+${w}` : `−${w}`}</span>
            </motion.p>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
