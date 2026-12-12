/*
 * MAQUETE: which lights are still on at home, shown on a plaster model of the
 * house instead of a list of switches. Outside it is all white; a room that is on
 * is gold inside and spills on the birch base. Tap a room to flip it, or run the
 * finger through the house and every room it crosses takes the same state.
 */
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-12-maquete",
  date: "2026-12-12",
  title: "Maquete",
  label: "MAQUETE",
  hint: "tap a room · or drag through the house to sweep",
  hintTouch: "passe o dedo pelos cômodos",
  formula: "modo = !aceso(c₀) · ∀c sob o dedo: aceso(c) = modo · brilho da base = Σ acesos / 5",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "material", intensity: "medium", response: "direct" },
  rationale: "componente do dia a partir de Smart home mobile app (behance/ui-ux): por fora branco, por dentro ouro. dia par: objeto físico (maquete de gesso numa base de bétula). drag porque a interação de hoje é scroll; material em vez de light pra não repetir a família do dia.",
  inspiration: "Tudo no projeto é branco e arredondado por fora, e o dourado só aparece onde a casca se abre: a cor quer dizer que tem alguém ali dentro.",
  sketches: [
    "Trinco de porta pesado que se arrasta pra trancar a casa: perdeu porque é um interruptor só, e a biblioteca já tem alavanca, deslizar pra confirmar e cortina.",
    "Conjunto de cartões de cômodo em relevo, cada um com seu botão de luz: perdeu porque é a lista de sempre com sombra, e não mostra onde fica o que está aceso.",
  ],
  source: {
    title: "Smart home mobile app",
    url: "https://www.behance.net/gallery/258896237/Smart-home-mobile-app",
    studio: "Roman Lieli, Olga Lieli",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-12-smart-home-mobile-app/ref-1.jpg",
      "lab/.refs/2026-12-12-smart-home-mobile-app/ref-2.gif",
      "lab/.refs/2026-12-12-smart-home-mobile-app/ref-3.png",
    ],
  },
  catalogo: {
    nome: "house-lights",
    titulo: "Luzes da casa",
    descricao: "As luzes da casa numa maquete: cômodo aceso fica dourado por dentro, um toque troca um cômodo e passar o dedo apaga ou acende todos no caminho.",
    tags: ["casa", "luz", "automação", "cômodo", "maquete", "arrastar"],
    familia: "controles",
    quando: "Ver de relance o que ficou ligado em até seis espaços e desligar vários de uma vez: casa, estúdio, salas de um escritório.",
    evite: "Prédios com muitos ambientes (use uma lista com busca) ou controle de intensidade e cor da lâmpada.",
  },
};

// furniture as plaster silhouettes, standing on the floor of a 100 × 60 room
const ROOMS = [
  { name: "Sótão", box: "left-1/2 top-[34px] h-[46px] w-[46px] -translate-x-1/2 rounded-full", art: "" },
  { name: "Quarto", box: "left-[20px] top-[104px] h-[62px] w-[132px] rounded-[12px]", art: "M16 60V34q0-3 3-3t3 3v10h50q10 0 10 10v6H77v-4H22v4ZM26 44v-5q0-3 3-3h12q3 0 3 3v5Z" },
  { name: "Banheiro", box: "left-[162px] top-[104px] h-[62px] w-[82px] rounded-[12px]", art: "M14 40h72q0 16-12 17v3h-6v-3H32v3h-6v-3Q14 56 14 40ZM76 40V25q0-6-6-6t-6 5h4q0-1 2-1 2 0 2 3v14Z" },
  { name: "Cozinha", box: "left-[20px] top-[176px] h-[62px] w-[82px] rounded-[12px]", art: "M12 40h76v4h-4v16H16V44h-4ZM24 40v-9h18v9ZM42 34h7v3h-7ZM62 40V29h4v11Z" },
  { name: "Sala", box: "left-[112px] top-[176px] h-[62px] w-[132px] rounded-[12px]", art: "M18 60v-3q-5 0-5-6v-7q0-4 4-4t4 4v4h36v-4q0-4 4-4t4 4v7q0 6-5 6v3h-4v-3H22v3ZM22 46V36q0-4 4-4h26q4 0 4 4v10ZM78 60v-2h4V30h2v28h4v2ZM75 30l4-11h8l4 11Z" },
] as const;
const N = ROOMS.length;
const PLASTER = "linear-gradient(168deg, var(--gesso), color-mix(in oklab, var(--gesso) 88%, oklch(0.45 0.02 260)))";
const ROOF = "M8 97Q-7 97 4 86L117 9Q132 0 147 9L260 86Q271 97 256 97Z";

export default function Maquete({ core = false }: { /** Só o núcleo: a casa e o gesto, sem título nem resumo. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const house = React.useRef<HTMLDivElement>(null);
  const [on, setOn] = React.useState<boolean[]>([false, true, false, false, true]);
  const sweep = React.useRef<{ to: boolean; seen: Set<number> } | null>(null);
  const lit = on.filter(Boolean).length;
  const names = ROOMS.filter((_, i) => on[i]).map((r) => r.name.toLowerCase());
  const text = lit === 0 ? "Tudo apagado." : lit === N ? "A casa inteira acesa." : `${lit === 1 ? "Acesa" : "Acesas"}: ${names.join(", ").replace(/, ([^,]*)$/, " e $1")}.`;

  const set = (i: number, to: boolean) => {
    setOn((s) => (s[i] === to ? s : s.map((v, k) => (k === i ? to : v))));
    navigator.vibrate?.(6);
  };
  const under = (x: number, y: number) =>
    [...(house.current?.querySelectorAll("[data-room]") ?? [])].findIndex((el) => {
      const r = el.getBoundingClientRect();
      return x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4;
    });
  const pass = (x: number, y: number) => {
    const i = under(x, y);
    const s = sweep.current;
    if (i < 0 || !s || s.seen.has(i)) return;
    if (!s.seen.size) s.to = !on[i]; // the first room decides: sweeping turns the rest the same way
    s.seen.add(i);
    set(i, s.to);
  };
  const fade = reduce ? { duration: 0 } : { duration: 0.42, ease: "easeOut" as const };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center [--gesso:oklch(0.975_0.006_85)] [--ouro:oklch(0.86_0.15_84)] [--sombra:oklch(0.68_0.02_265)] dark:[--gesso:oklch(0.83_0.012_260)] dark:[--sombra:oklch(0.36_0.025_265)] ${core ? "" : "gap-4 rounded-tile bg-casa-tile p-5"}`}>
      {!core && <span className="w-full max-w-[300px] text-[15px] font-medium tracking-[-0.01em] text-casa-fg">Luzes da casa</span>}
      <div
        ref={house}
        data-lab-target=""
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          sweep.current = { to: true, seen: new Set() };
          pass(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!sweep.current) return;
          for (const m of e.nativeEvent.getCoalescedEvents?.() ?? []) pass(m.clientX, m.clientY); // a fast sweep skips no room
          pass(e.clientX, e.clientY);
        }}
        onPointerUp={() => (sweep.current = null)}
        onPointerCancel={() => (sweep.current = null)}
        className="relative isolate h-[278px] w-[264px] cursor-pointer touch-none select-none"
      >
        {/* the birch base, and the light that falls on it */}
        <span aria-hidden className="absolute inset-x-[-9px] bottom-0 h-[26px] rounded-[10px] [background:repeating-linear-gradient(91deg,oklch(0.6_0.06_70/0.14)_0_1px,transparent_1px_9px),linear-gradient(180deg,oklch(0.87_0.06_78),oklch(0.77_0.07_72)_52%,oklch(0.6_0.07_66))] [box-shadow:inset_0_1px_0_oklch(1_0_0/0.55),0_16px_22px_-10px_oklch(0_0_0/0.45),0_2px_3px_oklch(0_0_0/0.3)]" />
        <motion.span aria-hidden initial={false} animate={{ opacity: lit / N }} transition={fade} className="absolute inset-x-0 bottom-[13px] h-[13px] [background:radial-gradient(50%_100%_at_50%_0,oklch(0.97_0.14_88),transparent)]" />
        <span aria-hidden className="absolute inset-x-[14px] bottom-[19px] h-[7px] rounded-[50%] bg-[oklch(0.3_0.04_60/0.45)] blur-[3px]" />
        {/* body, then the roof that overhangs it and drops a shadow on the wall */}
        <span aria-hidden style={{ background: PLASTER }} className="absolute inset-x-[10px] bottom-[23px] top-[90px] rounded-b-[14px] [box-shadow:inset_0_12px_9px_-2px_oklch(0.3_0.03_265/0.2),inset_-6px_0_10px_-4px_oklch(0.3_0.03_265/0.25),inset_2px_0_0_oklch(1_0_0/0.5)]" />
        <svg aria-hidden viewBox="0 0 264 100" className="absolute inset-x-0 top-0 h-[100px] w-full overflow-visible [filter:drop-shadow(0_3px_3px_oklch(0.2_0.03_265/0.35))]">
          <path d={ROOF} fill="var(--gesso)" />
          <path d="M5 86.5L117.5 10Q132 1 146.5 10L259 86.5" fill="none" stroke="oklch(1 0 0)" strokeWidth={2} strokeLinecap="round" opacity={0.65} />
        </svg>
        {ROOMS.map((r, i) => (
          <button
            key={r.name}
            type="button"
            role="switch"
            aria-checked={on[i]}
            aria-label={`Luz: ${r.name}`}
            data-room=""
            onClick={(e) => e.detail === 0 && set(i, !on[i])} // keyboard; a finger goes through the sweep
            className={`absolute overflow-hidden bg-[var(--sombra)] outline-none [box-shadow:0_1.5px_0_oklch(1_0_0/0.7),0_-1px_0_oklch(0.3_0.03_265/0.25)] focus-visible:[box-shadow:var(--focus)] ${r.box}`}
          >
            {/* the gold room fades in over the dark one */}
            <motion.span initial={false} animate={{ opacity: on[i] ? 1 : 0 }} transition={fade} className="absolute inset-0 [background:radial-gradient(70%_95%_at_50%_12%,oklch(0.99_0.06_95),transparent_70%),linear-gradient(180deg,var(--ouro),oklch(0.74_0.15_66))]" />
            <span className="absolute inset-x-0 bottom-0 h-[7px] bg-[oklch(0_0_0/0.14)]" />
            {r.art && (
              <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMax meet" className="absolute inset-x-0 bottom-[3px] h-[52px] w-full">
                <path d={r.art} fill={on[i] ? "oklch(0.44 0.09 52)" : "color-mix(in oklab, var(--sombra) 74%, oklch(0.15 0.02 265))"} className="transition-[fill] duration-[var(--dur-slow)]" />
              </svg>
            )}
            <span className="absolute left-1/2 top-0 h-[9px] w-px bg-[oklch(0.25_0.02_265/0.6)]" />
            <motion.span initial={false} animate={{ scale: on[i] ? 1 : 0.82 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 16 }} className={`absolute left-1/2 top-[8px] -ml-[5px] size-[10px] rounded-full ${on[i] ? "bg-[oklch(0.995_0.03_95)] [box-shadow:0_0_12px_4px_oklch(0.98_0.11_92/0.9)]" : "bg-[oklch(0.72_0.015_265)]"}`} />
            <span className="absolute inset-0 rounded-[inherit] [box-shadow:inset_0_5px_7px_oklch(0.15_0.03_265/0.42),inset_4px_0_6px_-3px_oklch(0.15_0.03_265/0.35)]" />
          </button>
        ))}
      </div>
      {!core && <p aria-live="polite" className="w-full max-w-[300px] text-[14px] leading-snug text-casa-fg-2">{text}</p>}
    </div>
  );
}
