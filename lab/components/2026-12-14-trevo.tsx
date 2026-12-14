/*
 * TREVO: the four main sections of an app on one thumb-sized rocker. Four
 * bone-white petals sit on a cobalt enamel plate; drag from anywhere toward a
 * petal and the whole plate rocks toward your finger, that petal sinks and
 * fills with lime from the hub out, and letting go latches that section. A tap
 * on a petal works too, and the arrow keys rock it the same way.
 */
import * as React from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";
import { useIdle } from "../hooks";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-14-trevo",
  date: "2026-12-14",
  title: "Trevo",
  label: "TREVO",
  hint: "drag toward a petal · arrows work too",
  hintTouch: "arraste até uma pétala e solte",
  formula: "θ = atan2(Δy, Δx) · i = round(θ / 90°) mod 4 if |Δ| > 14 · tilt = clamp(Δ / 7, ±11°) spring(k 300 c 22)",
  rules: ["one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "material", intensity: "subtle", response: "spring" },
  rationale: "componente do dia a partir de Sergi Mi • Uixlover (behance/ui-ux): navegação em quatro pétalas em volta de um centro. dia par: objeto físico, esmalte cobalto e pétalas de osso com acento lima. aposta: material 8/12, subtle 23/36 · exploração: spring 11/22 (a placa bascula numa mola) · drag 12/19 porque a interação de hoje é pointer.",
  inspiration: "A marca inteira cabe numa flor de quatro pétalas e o app usa essa mesma flor como navegação: quatro destinos em volta de um centro, alcançados por um gesto só a partir do meio.",
  sketches: [
    "Placar dentro de uma lente de vidro que amplia o número sob o dedo: perdeu porque a família óptica tem 0 de 2 aprovados e o número de placar é métrica inventada fora de um app de esporte.",
    "Radar de habilidades que você puxa ponta por ponta pra montar um perfil: perdeu porque é gráfico de dado inventado, sem tarefa real, e não fica legível num cartão de 235px.",
  ],
  source: {
    title: "Lunda Padel Ecosystem — Mobile App / Website / Branding",
    url: "https://www.behance.net/gallery/258404621/Lunda-Padel-Ecosystem-Mobile-App-Website-Branding",
    studio: "Sergi Mi • Uixlover",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-14-lunda-padel-ecosystem-mobile-app-website/ref-1.png",
      "lab/.refs/2026-12-14-lunda-padel-ecosystem-mobile-app-website/ref-2.png",
      "lab/.refs/2026-12-14-lunda-padel-ecosystem-mobile-app-website/ref-3.png",
    ],
  },
  catalogo: {
    nome: "petal-rocker",
    titulo: "Navegação em trevo",
    descricao: "Trocar entre as quatro seções principais de um app num botão basculante de quatro pétalas: arrastar do centro inclina a placa e afunda a pétala, soltar trava a seção.",
    tags: ["navegação", "menu radial", "abas", "mobile", "polegar", "seção"],
    familia: "controles",
    quando: "App com exatamente quatro seções principais em que o polegar alcança o centro da tela, ou um atalho flutuante de navegação.",
    evite: "Mais de quatro destinos ou seções sem ícone claro, que pedem uma barra de abas com texto.",
  },
};

const SECTIONS = [
  { name: "Início", key: "ArrowUp", icon: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" /> },
  { name: "Agenda", key: "ArrowRight", icon: <><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></> },
  { name: "Mensagens", key: "ArrowDown", icon: <path d="M5 6h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" /> },
  { name: "Perfil", key: "ArrowLeft", icon: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></> },
];
const N = SECTIONS.length;
const TILT = 11;
const SPRING = { stiffness: 300, damping: 22 };
const enamel = (p: number, to: string) => `color-mix(in oklab, var(--esmalte) ${p}%, ${to})`;
const bone = (p: number, to: string) => `color-mix(in oklab, var(--osso) ${p}%, ${to})`;
const clamp = (v: number) => Math.max(-TILT, Math.min(TILT, v));

function Petal({ k, pressed, on }: { k: number; pressed: boolean; on: boolean }) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : ({ type: "spring", stiffness: 520, damping: 28 } as const);
  return (
    <span aria-hidden className="absolute inset-0" style={{ transform: `rotate(${k * 90}deg)` }}>
      <motion.span
        initial={false}
        animate={{ y: pressed ? 3 : 0, scale: pressed ? 0.95 : 1 }}
        transition={t}
        className="absolute left-1/2 top-[7%] -ml-[17%] h-[38%] w-[34%] overflow-hidden rounded-[50%]"
        style={{
          background: `radial-gradient(120% 90% at 50% 18%, ${bone(100, "white")}, ${bone(92, "black")} 70%, ${bone(78, "black")})`,
          boxShadow: `inset 0 1.5px 0 ${bone(40, "white")}, inset 0 -2px 3px ${bone(70, "black")}, 0 2px 0 ${enamel(55, "black")}, 0 7px 12px -6px color-mix(in oklab, black 50%, transparent)`,
        }}
      >
        <motion.span
          initial={false}
          animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }}
          className="absolute inset-0 origin-bottom rounded-[50%]"
          style={{ background: `radial-gradient(110% 80% at 50% 25%, color-mix(in oklab, var(--lima) 70%, white), var(--lima) 60%, color-mix(in oklab, var(--lima) 75%, black))` }}
        />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="absolute left-1/2 top-1/2 size-[46%] -translate-x-1/2 -translate-y-1/2" style={{ rotate: `${-k * 90}deg`, color: on ? enamel(70, "black") : enamel(80, "var(--osso)") }}>
          {SECTIONS[k].icon}
        </svg>
      </motion.span>
    </span>
  );
}

export default function Trevo({ core = false }: { /** Só o núcleo: a placa com as quatro pétalas, sem o nome da seção. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const [picked, setPicked] = React.useState(1);
  const [aim, setAim] = React.useState<number | null>(null);
  const rx = useSpring(0, SPRING);
  const ry = useSpring(0, SPRING);
  const glintX = useTransform(ry, (v) => -v * 2.4);
  const glintY = useTransform(rx, (v) => v * 2.4);
  const idleStep = React.useRef(0);

  const tilt = (dx: number, dy: number) => {
    const set = (m: typeof rx, v: number) => (reduce ? m.jump(0) : m.set(v));
    set(rx, clamp(-dy / 7));
    set(ry, clamp(dx / 7));
  };
  const toward = (k: number, mag = 60) => {
    const a = (k * Math.PI) / 2 - Math.PI / 2;
    tilt(Math.cos(a) * mag, Math.sin(a) * mag);
  };
  const poke = useIdle(ref, () => {
    const k = idleStep.current++ % (N + 1);
    if (k === N) return (setAim(null), tilt(0, 0));
    setAim(k);
    toward(k, 40);
  }, 1600);

  const read = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < 14) return { dx, dy, k: null };
    const k = (Math.round(Math.atan2(dy, dx) / (Math.PI / 2)) + 1 + N) % N;
    return { dx, dy, k };
  };
  const latch = (k: number | null) => {
    poke();
    tilt(0, 0);
    setAim(null);
    if (k === null || k === picked) return;
    navigator.vibrate?.(8);
    setPicked(k);
  };
  const down = React.useRef(false);

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-5 [--esmalte:color-mix(in_oklab,var(--chart-3)_82%,var(--chart-2))] [--osso:color-mix(in_oklab,var(--casa-bg)_92%,var(--chart-4))] [--lima:color-mix(in_oklch,var(--chart-4)_68%,var(--chart-2))] dark:[--esmalte:color-mix(in_oklab,var(--chart-1)_80%,black)] dark:[--osso:color-mix(in_oklab,white_88%,var(--chart-3))] dark:[--lima:color-mix(in_oklch,var(--chart-2)_55%,var(--chart-3))] ${core ? "" : "rounded-[var(--r-surface)] bg-card p-6"}`}>
      <div className="[perspective:640px]">
        <motion.div
          ref={ref}
          role="tablist"
          aria-label="Seções"
          data-lab-target=""
          tabIndex={0}
          style={{ rotateX: rx, rotateY: ry, background: `radial-gradient(90% 90% at 40% 30%, ${enamel(85, "white")}, var(--esmalte) 55%, ${enamel(70, "black")})`, boxShadow: `inset 0 2px 0 ${enamel(55, "white")}, inset 0 -3px 6px ${enamel(50, "black")}, 0 2px 0 ${enamel(40, "black")}, 0 18px 28px -14px color-mix(in oklab, var(--esmalte) 60%, black)` }}
          className="relative size-[clamp(176px,52vw,212px)] cursor-grab touch-none select-none rounded-full outline-none [transform-style:preserve-3d] focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            down.current = true;
            poke();
            const { dx, dy, k } = read(e);
            setAim(k);
            tilt(dx, dy);
          }}
          onPointerMove={(e) => {
            if (!down.current) return;
            poke();
            const { dx, dy, k } = read(e);
            if (k !== aim && k !== null) navigator.vibrate?.(4);
            setAim(k);
            tilt(dx, dy);
          }}
          onPointerUp={(e) => ((down.current = false), latch(read(e).k))}
          onPointerCancel={() => ((down.current = false), latch(null))}
          onKeyDown={(e) => {
            const k = SECTIONS.findIndex((s) => s.key === e.key);
            if (k < 0) return;
            e.preventDefault();
            toward(k);
            window.setTimeout(() => latch(k), reduce ? 0 : 140);
          }}
        >
          {/* the moving specular on the enamel */}
          <motion.span aria-hidden style={{ x: glintX, y: glintY }} className="pointer-events-none absolute inset-[12%] rounded-full opacity-60 [background:radial-gradient(40%_30%_at_35%_25%,color-mix(in_oklab,white_55%,transparent),transparent_70%)]" />
          {SECTIONS.map((s, k) => (
            <React.Fragment key={s.name}>
              <Petal k={k} pressed={aim === k} on={aim === null ? picked === k : aim === k} />
              <span role="tab" aria-selected={picked === k} aria-label={s.name} className="sr-only" />
            </React.Fragment>
          ))}
          {/* the hub the petals turn around */}
          <span aria-hidden className="absolute left-1/2 top-1/2 size-[17%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: `radial-gradient(circle at 40% 30%, ${bone(70, "white")}, ${bone(85, "black")})`, boxShadow: `0 1px 0 ${enamel(40, "black")}, 0 3px 6px -2px color-mix(in oklab, black 45%, transparent), inset 0 -1px 2px ${bone(70, "black")}` }} />
        </motion.div>
      </div>
      {!core && (
        <span aria-live="polite" className="text-[15px] font-medium tracking-[-0.01em] text-foreground">
          {SECTIONS[aim ?? picked].name}
        </span>
      )}
    </div>
  );
}
