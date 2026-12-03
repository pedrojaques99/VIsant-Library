/*
 * LOUVER v2: who can see this document, set by turning a window blind. Closed
 * slats = only you; each detent of scroll turns every blade further in
 * perspective, more daylight comes through the gaps and lands on the sill, and
 * the audience widens with it: team, company, anyone with the link, public.
 * Under reduced motion the blades land on the nearest detent instead of
 * travelling with the finger.
 */
import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-03-louver-v2",
  date: "2026-12-03",
  title: "Louver v2",
  label: "LOUVER",
  hint: "scroll to open the blind · who can see",
  hintTouch: "deslize pra abrir a persiana",
  formula: "θ = scrollTop / 48 · 21° · snap 5 · light = 1 − cos θ · shade = .3·cos θ",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "light", intensity: "subtle", response: "snap" },
  rationale: "revisão do louver (aprovado com pedido): mantém o estilo físico da original e as tags dela",
  revisionOf: "2026-11-07-louver",
  revisionNote: "\"Meio inútil\" + \"mais profundidade\" = a persiana ganha um trabalho real (quem pode ver o documento: fechada é só você, aberta é público) e as lâminas viram peças de verdade que giram em perspectiva, com face clara e sombra, e a luz que passa cai no peitoril.",
  catalogo: {
    nome: "visibility-blind",
    titulo: "Persiana de visibilidade",
    descricao: "Quem pode ver um documento, escolhido abrindo uma persiana: cada encaixe gira as lâminas, entra mais luz e o público aumenta.",
    tags: ["visibilidade", "compartilhar", "privacidade", "permissão", "persiana", "rolagem"],
    familia: "controles",
    quando: "Definir a visibilidade de um documento, quadro ou perfil numa escala do privado ao público.",
    evite: "Permissões por pessoa ou por papel (use uma lista de acesso) ou quando os níveis não são uma escala.",
  },
};

const STEP = 48;
const PER = 21;
const LEVELS = [
  ["Só eu", "Ninguém mais vê este documento."],
  ["Time", "Quem está no time vê e comenta."],
  ["Empresa", "Todo mundo da empresa pode abrir."],
  ["Quem tem o link", "Qualquer pessoa com o link vê, sem entrar."],
  ["Público", "Aparece na busca e no seu perfil."],
] as const;
const D = LEVELS.length;
const BORN = 2;
const SLATS = 7;
const mix = (c: string, p: number, to = "transparent") => `color-mix(in oklab, var(${c}) ${p}%, ${to})`;
const SKY = `linear-gradient(180deg, ${mix("--sun", 14, "white")}, ${mix("--sun", 34, "white")} 72%, ${mix("--sun", 52, "white")})`;
const BLADE = `linear-gradient(180deg, ${mix("--sun", 8, "white")}, ${mix("--sun", 16, "white")} 55%, ${mix("--sun", 30, "color-mix(in oklab, black 22%, white)")})`;

function Blade({ theta }: { theta: MotionValue<number> }) {
  const rotateX = useTransform(theta, (t) => -t);
  const shade = useTransform(theta, (t) => 0.3 * Math.cos((t * Math.PI) / 180));
  return (
    <motion.div style={{ rotateX, background: BLADE }} className="relative h-full w-full origin-center rounded-[3px] [box-shadow:inset_0_1px_0_color-mix(in_oklab,white_55%,transparent),0_3px_6px_-3px_color-mix(in_oklab,black_45%,transparent)]">
      <motion.span style={{ opacity: shade }} className="absolute inset-0 rounded-[3px] bg-[color-mix(in_oklab,var(--sun)_30%,black)]" />
    </motion.div>
  );
}

function Beam({ open, i }: { open: MotionValue<number>; i: number }) {
  const scaleY = useTransform(open, (o) => Math.max(0.04, o));
  const opacity = useTransform(open, (o) => Math.min(1, o * 2.2) * (1 - i * 0.16));
  return <motion.span style={{ scaleY, opacity, background: mix("--sun", 40, "white") }} className="h-full flex-1 origin-top rounded-[3px] blur-[2px]" />;
}

export default function Experiment({ core = false }: { /** Só o núcleo: sem leitura nem texto, pro card do catálogo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const scroller = React.useRef<HTMLDivElement>(null);
  const theta = useMotionValue(BORN * PER);
  const open = useTransform(theta, (t) => 1 - Math.cos((t * Math.PI) / 180));
  const [lvl, setLvl] = React.useState(BORN);

  React.useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = BORN * STEP;
  }, []);

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const d = Math.max(0, Math.min(D - 1, e.currentTarget.scrollTop / STEP));
    theta.set((reduce ? Math.round(d) : d) * PER);
    if (Math.round(d) !== lvl) setLvl(Math.round(d));
  };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center [--sun:var(--chart-5)] dark:[--sun:var(--chart-3)] ${core ? "" : "gap-5 rounded-tile bg-casa-tile p-5"}`}>
      <div className={`relative w-full ${core ? "max-w-[240px]" : "max-w-[300px]"}`}>
        {/* the window: frame → daylight → blades in perspective; the scroller sits on top */}
        <div className="relative aspect-[4/3.4] overflow-hidden rounded-[16px] p-2 [background:var(--casa-bg)] [box-shadow:inset_0_0_0_1px_var(--casa-line),inset_0_2px_6px_color-mix(in_oklab,black_14%,transparent),0_1px_0_color-mix(in_oklab,white_40%,transparent),0_14px_30px_-18px_color-mix(in_oklab,black_55%,transparent)]">
          <div className="relative h-full w-full overflow-hidden rounded-[10px] [perspective:520px]" style={{ background: SKY }}>
            <div aria-hidden className="absolute inset-0 flex flex-col justify-between -my-[2px] [transform-style:preserve-3d]">
              {Array.from({ length: SLATS }, (_, i) => (
                <div key={i} className="h-[15%] px-[2px]">
                  <Blade theta={theta} />
                </div>
              ))}
            </div>
            <div aria-hidden className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[color-mix(in_oklab,var(--sun)_30%,black)] opacity-40" />
          </div>
          <div
            ref={scroller}
            data-lab-target=""
            tabIndex={0}
            role="slider"
            aria-label="Quem pode ver"
            aria-valuemin={0}
            aria-valuemax={D - 1}
            aria-valuenow={lvl}
            aria-valuetext={LEVELS[lvl][0]}
            onScroll={onScroll}
            className="absolute inset-0 snap-y snap-mandatory touch-pan-y overflow-y-scroll rounded-[16px] outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
          >
            {Array.from({ length: D - 1 }, (_, i) => <div key={i} aria-hidden className="h-12 snap-start" />)}
            <div aria-hidden className="h-full snap-start" />
          </div>
        </div>
        {/* the sill: the light that got through, cast forward */}
        <div aria-hidden className="mx-4 flex h-10 gap-[5%] [transform:perspective(200px)_rotateX(52deg)] [transform-origin:top]">
          {Array.from({ length: 5 }, (_, i) => <Beam key={i} open={open} i={Math.abs(i - 2)} />)}
        </div>
      </div>
      {!core && (
        <div aria-live="polite" className="flex w-full max-w-[300px] flex-col">
          <span className="text-[20px] font-medium leading-tight tracking-[-0.02em] text-casa-fg">{LEVELS[lvl][0]}</span>
          <span className="mt-1 text-[13px] text-casa-fg-2">{LEVELS[lvl][1]}</span>
        </div>
      )}
    </div>
  );
}
