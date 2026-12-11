/*
 * ÍNDICE: release notes read in a native scroller, with the number of the note
 * you are on set big beside them. As a heading crosses the reading line the
 * numeral rolls to it on a spring, so you always know where you are in the list
 * without a progress bar, a sidebar or a second glance.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-03-indice",
  date: "2026-12-03",
  title: "Índice",
  label: "INDICE",
  hint: "scroll the notes · the number follows",
  hintTouch: "deslize as notas",
  formula: "i = max{ j : topⱼ − scrollTop ≤ 28 } · y = −i · L (k 260 c 26) · αⱼ = j = i ? 1 : .36",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "typography", intensity: "subtle", response: "spring" },
  rationale: "aposta: scroll 4/5, typography 4/5, subtle 14/22 · exploração: spring 8/17 · dia ímpar: interface plana, só tipografia e ritmo, sem objeto",
  catalogo: {
    nome: "note-index",
    titulo: "Índice de notas",
    descricao: "Lista de novidades rolada no dedo com o número da nota atual grande ao lado, que gira até ela quando o título cruza a linha de leitura.",
    tags: ["changelog", "novidades", "índice", "leitura", "rolagem", "seções"],
    familia: "conteudo",
    quando: "Novidades da versão, termos, FAQ ou onboarding em texto com três a nove seções curtas.",
    evite: "Documentos longos com subníveis (use um sumário lateral) ou listas que a pessoa filtra.",
  },
};

const NOTES = [
  ["Busca em tudo", "Um atalho abre a busca em projetos, arquivos e pessoas ao mesmo tempo."],
  ["Modo foco", "Esconde o menu e as notificações até você sair, sem perder o que estava aberto."],
  ["Exportar em PDF", "Qualquer quadro vira PDF com as fontes embutidas e os links funcionando."],
  ["Atalhos novos", "⌘K pra buscar, ⌘. pro modo foco e ⌘E pra exportar o quadro atual."],
  ["Mais leve no celular", "Doze ajustes de desempenho: abrir um projeto grande caiu pela metade."],
] as const;
const N = NOTES.length;
const pad = (n: number) => String(n).padStart(2, "0");

export default function Experiment({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const L = core ? 84 : 72; // one numeral line, px
  const [at, setAt] = React.useState(0);
  const f = useSpring(0, { stiffness: 260, damping: 26 });
  const y = useTransform(f, (v) => -v * L);
  const items = React.useRef<(HTMLElement | null)[]>([]);

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const s = e.currentTarget;
    let i = 0;
    items.current.forEach((el, j) => el && el.offsetTop - s.scrollTop <= 28 && (i = j));
    if (s.scrollTop + s.clientHeight >= s.scrollHeight - 2) i = N - 1;
    if (i === at) return;
    setAt(i);
    if (reduce) f.jump(i);
    else f.set(i);
  };

  return (
    <div className={`flex h-full w-full flex-col ${core ? "justify-center px-2" : "gap-4 rounded-tile bg-casa-tile p-5"}`}>
      {!core && <span className="font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">Novidades · 4.2</span>}
      <div className={`grid grid-cols-[auto_1fr] items-start gap-5 ${core ? "h-[220px]" : "h-[248px]"}`}>
        {/* the numeral: a one-line window over a reel of 01…05 */}
        <div aria-hidden className="flex items-start gap-1">
          <div className="overflow-hidden" style={{ height: L }}>
            <motion.div style={{ y }} className="flex flex-col">
              {NOTES.map((_, j) => (
                <span key={j} style={{ height: L, fontSize: L * 0.98 }} className="font-light leading-none tracking-[-0.06em] text-casa-fg [font-variant-numeric:tabular-nums]">
                  {pad(j + 1)}
                </span>
              ))}
            </motion.div>
          </div>
          <span className="pt-1 font-casa-mono text-[12px] text-casa-fg-3">/{pad(N)}</span>
        </div>
        {/* the input: a short native scroller, so finger, wheel and keyboard all work */}
        <div
          data-lab-target=""
          tabIndex={0}
          role="region"
          aria-label="Novidades da versão"
          onScroll={onScroll}
          className="relative h-full touch-pan-y overflow-y-scroll rounded-[10px] outline-none [mask-image:linear-gradient(180deg,black_78%,transparent)] [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
        >
          <ol className={`flex flex-col ${core ? "gap-7 pb-[150px]" : "gap-6 pb-[170px]"}`}>
            {NOTES.map(([h, body], j) => (
              <li key={h} ref={(el) => void (items.current[j] = el)} className="relative">
                <h3
                  className={`font-medium leading-tight tracking-[-0.02em] text-casa-fg transition-[opacity,transform] duration-[var(--dur-slow)] ease-[var(--ease-out)] ${core ? "text-[20px]" : "text-[17px]"} ${j === at ? "translate-x-[3px] opacity-100" : "translate-x-0 opacity-[0.36]"}`}
                >
                  {h}
                </h3>
                {!core && (
                  <p className={`mt-1.5 text-[13px] leading-snug text-casa-fg-2 transition-opacity duration-[var(--dur-slow)] ${j === at ? "opacity-100" : "opacity-50"}`}>{body}</p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
      {!core && (
        <span aria-live="polite" className="sr-only">
          Nota {at + 1} de {N}: {NOTES[at][0]}
        </span>
      )}
    </div>
  );
}
