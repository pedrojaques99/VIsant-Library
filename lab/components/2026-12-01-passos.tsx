/*
 * PASSOS: a setup checklist set as one centred column of type. Only the step you
 * are on is in full ink; hold it and the accent runs through the words left to
 * right, and when it reaches the end the step is done and the column moves up
 * one line to the next. A hold, not a tap, because each step is a commitment.
 */
import * as React from "react";
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  id: "2026-12-01-passos",
  date: "2026-12-01",
  title: "Passos de configuração",
  label: "PASSOS",
  hint: "hold the current step to complete it",
  hintTouch: "segure o passo atual até encher",
  formula: "fill = t / 900 ms (linear, solta → volta k 380 c 32) · ink = 1 → done + 1 · y = −done · 48",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-press", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "press", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "componente do dia a partir de Studio 6 (behance/ui-ux): coluna de títulos centrada em que só o atual fica em tinta cheia. dia ímpar: interface plana, só tipografia e movimento. input press porque a interação do dia usa pointer e a revisão do dia (fuso) já é rolagem de lista.",
  kind: "component",
  inspiration: "Uma coluna de títulos centrada, em tinta apagada, onde só o item atual fica preto, é índice e destaque ao mesmo tempo, sem moldura nenhuma.",
  sketches: [
    "Índice de arquivos recentes que rola sob uma linha de leitura: perdeu porque repete o Leitor de fuso, que é a revisão de hoje, com a mesma lista rolando numa janela.",
    "Trilho lateral com o nome da seção girado 90°, que troca ao rolar a página: perdeu porque texto deitado não se lê no celular e navegar seções já tem âncora.",
  ],
  source: {
    title: "Studio 6 | Contemporary Photography Gallery Website",
    url: "https://www.behance.net/gallery/253988735/Studio-6-Contemporary-Photography-Gallery-Website",
    studio: "Yuliia Lutsenko",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-01-studio-6-contemporary-photography-galler/ref-1.png",
      "lab/.refs/2026-12-01-studio-6-contemporary-photography-galler/ref-2.png",
      "lab/.refs/2026-12-01-studio-6-contemporary-photography-galler/ref-3.png",
    ],
  },
  catalogo: {
    nome: "step-column",
    titulo: "Coluna de passos",
    descricao: "Checklist de configuração em uma coluna de texto centrada: só o passo atual fica em tinta cheia, segurar enche a frase e a coluna sobe pro próximo.",
    tags: ["onboarding", "checklist", "passos", "configuração", "segurar", "tipografia"],
    familia: "controles",
    quando: "Primeiros passos de uma conta ou projeto, de três a sete etapas feitas em ordem, quando cada uma é uma confirmação.",
    evite: "Etapas que podem ser feitas em qualquer ordem (use uma lista com caixas) ou formulários longos dentro de cada passo.",
  },
};

const STEPS = ["Conectar o domínio", "Convidar o time", "Importar os contatos", "Escolher o plano", "Publicar o site"];
const N = STEPS.length;
const H = 48;
const HOLD = 0.9;

export default function Passos({ core = false }: { /** Só o núcleo: a coluna de passos e o segurar, sem rótulo nem contagem. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [done, setDone] = React.useState(1);
  const ink = useMotionValue(0);
  const y = useSpring(-H, { stiffness: 380, damping: 32 });
  const line = useTransform(ink, (v) => v / 100);
  const clip = useMotionTemplate`inset(0 calc(100% - ${ink}%) 0 0)`;
  const run = React.useRef<ReturnType<typeof animate> | null>(null);

  React.useEffect(() => {
    if (reduce) y.jump(-done * H);
    else y.set(-done * H);
  }, [done, reduce, y]);
  React.useEffect(() => {
    if (done < N) return;
    const t = window.setTimeout(() => setDone(0), 2200); // the demo starts over
    return () => window.clearTimeout(t);
  }, [done]);

  const finish = () => {
    run.current?.stop();
    ink.jump(0);
    navigator.vibrate?.([6, 40, 10]);
    setDone((d) => Math.min(N, d + 1));
  };
  const start = () => {
    if (done >= N) return;
    if (reduce) return finish();
    run.current = animate(ink, 100, { duration: HOLD * (1 - ink.get() / 100), ease: "linear", onComplete: finish });
  };
  const stop = () => {
    run.current?.stop();
    if (ink.get() < 100) animate(ink, 0, { type: "spring", stiffness: 380, damping: 32 });
  };

  return (
    <div className={`flex w-full select-none flex-col items-center ${core ? "h-full justify-center" : "rounded-tile bg-casa-tile px-4 py-6"}`}>
      {!core && (
        <span aria-live="polite" className="mb-4 font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">
          {done < N ? `Passo ${done + 1} de ${N}` : "Tudo pronto"}
        </span>
      )}
      <div className="relative w-full overflow-hidden [mask-image:linear-gradient(180deg,transparent,black_28%,black_72%,transparent)]" style={{ height: 5 * H }}>
        <motion.ol style={{ y, paddingTop: 2 * H }} className="flex flex-col items-center">
          {STEPS.map((s, j) => {
            const now = j === done;
            return (
              <li key={s} style={{ height: H }} className="flex items-center">
                {now ? (
                  <button
                    type="button"
                    data-lab-target=""
                    aria-label={`${s}: segure para concluir`}
                    onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), start())}
                    onPointerUp={stop}
                    onPointerCancel={stop}
                    onContextMenu={(e) => e.preventDefault()}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), finish())}
                    className="relative min-h-11 touch-none cursor-pointer whitespace-nowrap rounded-control px-3 text-[24px] leading-none tracking-[-0.02em] outline-none [-webkit-touch-callout:none] focus-visible:[box-shadow:var(--focus)]"
                  >
                    <span className="text-casa-fg">{s}</span>
                    <motion.span aria-hidden style={{ clipPath: clip }} className="absolute inset-0 flex items-center px-3 text-[var(--chart-1)]">
                      {s}
                    </motion.span>
                    <motion.span aria-hidden style={{ scaleX: line }} className="absolute inset-x-3 bottom-0.5 h-[2px] origin-left rounded-full bg-[var(--chart-1)]" />
                  </button>
                ) : (
                  <span className={`whitespace-nowrap text-[17px] leading-none ${j < done ? "text-casa-fg-3 line-through decoration-1" : "text-casa-fg-3"}`}>{s}</span>
                )}
              </li>
            );
          })}
        </motion.ol>
      </div>
    </div>
  );
}

