/*
 * DETENT v2: playback speed set by tipping a machined tray with five dimples. The
 * steel ball is simulated (gravity, a well per dimple, friction), so it hesitates
 * on the lip, drops in, rocks and settles, and its grain turns as it rolls.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useCoarse, useIdle, useInView, useTilt } from "../hooks";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-09-detent-v2",
  date: "2026-12-09",
  title: "Detent v2",
  label: "DETENT",
  hint: "drag sideways to tip the tray · arrows work too",
  hintTouch: "arraste de lado ou incline o celular",
  formula: "ẍ = 26·sin θ − 9·sin 2πx − 2.4ẋ · lift = 5(1 − cos 2πx)/2 · roll = x·P / r · n = round(x) at rest",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-tilt", "mobile-perf"],
  status: "candidate",
  tags: { input: "tilt", family: "mechanical", intensity: "subtle", response: "snap" },
  rationale: "revisão do detent (aprovado com pedido): mantém o estilo físico da original e as tags dela",
  revisionOf: "2026-11-08-detent",
  revisionNote: "\"Melhorar a animação\" e \"não gira, fake, não fluido\" = a esfera deixa de ser uma mola até um alvo e passa a ser simulada (gravidade, poço em cada cavidade, atrito), então hesita na borda, cai, balança e assenta, e gira de verdade enquanto rola; \"burilar end to end, bolinha crua\" = esfera de aço em camadas (reflexo do ambiente, grão escovado que gira, brilho fixo na luz, sombra de contato) numa bandeja de alumínio usinado, e a bandeja ganha uma função real: a velocidade de reprodução.",
  catalogo: {
    nome: "detent-speed",
    titulo: "Velocidade na bandeja",
    descricao: "Velocidade de reprodução escolhida inclinando uma bandeja de cinco cavidades: a esfera de aço rola, hesita na borda e assenta na velocidade.",
    tags: ["velocidade", "reprodução", "áudio", "vídeo", "seletor", "inclinar"],
    familia: "controles",
    quando: "Players de áudio, vídeo ou aula com poucas velocidades fixas, quando o controle pode ter presença.",
    evite: "Valores contínuos ou mais de cinco opções (use um slider) e telas densas de configuração.",
  },
};

const SPEEDS = ["0,5×", "0,75×", "1×", "1,5×", "2×"];
const MAX = 28; // degrees of tilt
const B = 30; // ball diameter, px
const lerp = (p: number, a: string, b: string) => `color-mix(in oklab, ${a} ${p}%, ${b})`;
const FG = "black"; // the material is the same in both themes: bead-blasted aluminium, polished steel
const BG = "white";
const ALU = `linear-gradient(180deg, ${lerp(30, FG, BG)}, ${lerp(14, FG, BG)} 45%, ${lerp(44, FG, BG)})`;
const STEEL = `radial-gradient(circle at 36% 30%, ${lerp(4, FG, BG)} 0 9%, ${lerp(30, FG, BG)} 24%, ${lerp(62, FG, BG)} 52%, ${lerp(88, FG, BG)} 64%, ${lerp(46, FG, BG)} 78%, ${lerp(70, FG, BG)} 100%)`;
const GRAIN = `repeating-conic-gradient(from 0deg, ${lerp(7, BG, "transparent")} 0 4deg, ${lerp(6, FG, "transparent")} 4deg 9deg)`;

export default function DetentV2({ core = false }: { /** Só o núcleo: bandeja e esfera, sem título nem números. */ core?: boolean } = {}) {
  const box = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const coarse = useCoarse();
  const inView = useInView(box);
  const P = core ? 52 : 56; // px between dimples
  const tilt = useMotionValue(0);
  const xm = useMotionValue(0); // ball position, in dimples (−2 … 2)
  const s = React.useRef({ x: 0, v: 0 });
  const [n, setN] = React.useState(0);
  const drag = React.useRef<{ x: number; from: number } | null>(null);

  const trayRot = useTransform(tilt, (t) => t * 0.3);
  const ballX = useTransform(xm, (x) => x * P);
  const ballY = useTransform(xm, (x) => -5 * (1 - Math.cos(2 * Math.PI * x)) / 2);
  const roll = useTransform(xm, (x) => ((x * P) / (B / 2)) * (180 / Math.PI));
  const shadowS = useTransform(xm, (x) => 1 - 0.25 * (1 - Math.cos(2 * Math.PI * x)) / 2);

  const settle = React.useCallback((k: number) => void (k !== n && (setN(k), navigator.vibrate?.(5))), [n]);

  React.useEffect(() => {
    if (!inView || reduce) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const b = s.current, a = 26 * Math.sin((tilt.get() * Math.PI) / 180) - 9 * Math.sin(2 * Math.PI * b.x) - 2.4 * b.v;
      (b.v += a * dt), (b.x += b.v * dt);
      if (Math.abs(b.x) > 2.2) (b.x = Math.sign(b.x) * 2.2), (b.v *= -0.3);
      xm.set(b.x);
      if (Math.abs(b.v) < 0.05) settle(Math.round(b.x));
      raf = requestAnimationFrame(step);
    };
    let raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, tilt, xm, settle]);

  const jumpTo = (k: number) => ((k = Math.max(-2, Math.min(2, k))), (s.current = { x: k, v: 0 }), xm.set(k), settle(k));
  // under reduced motion the value lands on the dimple, no travel
  const setTilt = (t: number) => (tilt.set(t), reduce && Math.abs(t / 12 - n) > 0.65 && jumpTo(Math.round(t / 12)));
  const level = () => (reduce ? tilt.set(0) : animate(tilt, 0, { type: "spring", stiffness: 260, damping: 22 }));
  const poke = useIdle(box, () => {
    const d = s.current.x >= 1.5 ? -1 : s.current.x <= -1.5 ? 1 : Math.random() < 0.5 ? -1 : 1;
    animate(tilt, [0, d * 24, 0], { duration: 0.9, times: [0, 0.35, 1] });
  }, 3200);
  const gyro = useTilt((g) => !drag.current && (poke(), setTilt(Math.max(-MAX, Math.min(MAX, g * 0.9)))));

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center ${core ? "" : "gap-6 rounded-tile bg-casa-tile p-5"}`}>
      {!core && (
        <div className="flex w-full items-baseline justify-between">
          <span className="font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">Velocidade</span>
          <span aria-hidden className="text-[34px] font-medium leading-none tracking-[-0.04em] text-casa-fg [font-variant-numeric:tabular-nums]">{SPEEDS[n + 2]}</span>
        </div>
      )}
      <div
        ref={box}
        data-lab-target="" tabIndex={0} role="slider" aria-label="Velocidade de reprodução"
        aria-valuemin={0} aria-valuemax={4} aria-valuenow={n + 2} aria-valuetext={SPEEDS[n + 2]}
        onKeyDown={(e) => {
          const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (d) (e.preventDefault(), jumpTo(n + d));
        }}
        onPointerDown={(e) => {
          if (coarse) gyro.enable();
          poke(), e.currentTarget.setPointerCapture(e.pointerId), (drag.current = { x: e.clientX, from: tilt.get() });
        }}
        onPointerMove={(e) => drag.current && (poke(), setTilt(Math.max(-MAX, Math.min(MAX, drag.current.from + ((e.clientX - drag.current.x) / 120) * MAX))))}
        onPointerUp={() => ((drag.current = null), level())}
        onPointerCancel={() => ((drag.current = null), level())}
        className="flex cursor-grab touch-none select-none flex-col items-center rounded-[20px] px-3 py-8 outline-none focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing"
      >
        <motion.div style={{ rotate: trayRot }} className="relative">
          {/* the tray: machined aluminium, a recessed channel, five dimples */}
          <div className="relative rounded-full p-[5px]" style={{ width: 4 * P + 64, background: ALU, boxShadow: `0 1px 0 ${lerp(30, BG, "transparent")} inset, 0 2px 3px ${lerp(30, "black", "transparent")}, 0 14px 26px -10px ${lerp(55, "black", "transparent")}` }}>
            <div className="relative h-[30px] rounded-full" style={{ background: lerp(22, FG, BG), boxShadow: `0 3px 6px ${lerp(45, "black", "transparent")} inset, 0 -1px 0 ${lerp(40, BG, "transparent")} inset` }}>
              {SPEEDS.map((_, i) => (
                <span key={i} className="absolute top-1/2 size-[22px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `calc(50% + ${(i - 2) * P}px)`, background: `radial-gradient(circle at 50% 70%, ${lerp(10, FG, BG)}, ${lerp(40, FG, BG)} 70%)`, boxShadow: `0 3px 4px ${lerp(55, "black", "transparent")} inset, 0 -1px 0 ${lerp(50, BG, "transparent")} inset` }} />
              ))}
            </div>
          </div>
          {/* the ball: contact shadow, steel body, grain that turns, highlight that does not */}
          <motion.div aria-hidden style={{ x: ballX }} className="pointer-events-none absolute left-1/2 top-[20px]">
            <motion.span style={{ scaleX: shadowS }} className="absolute left-1/2 top-[11px] h-[6px] w-[26px] -translate-x-1/2 rounded-full bg-[color-mix(in_oklab,black_45%,transparent)] blur-[2px]" />
            <motion.div style={{ y: ballY, width: B, height: B, marginLeft: -B / 2, marginTop: -B + 6 }} className="relative overflow-hidden rounded-full">
              <span className="absolute inset-0" style={{ background: STEEL }} />
              <motion.span style={{ rotate: roll, background: GRAIN }} className="absolute inset-0 rounded-full mix-blend-overlay" />
              <motion.span style={{ rotate: roll }} className="absolute inset-0">
                <span className="absolute left-1/2 top-[3px] h-[5px] w-[2px] -translate-x-1/2 rounded-full" style={{ background: lerp(55, FG, "transparent") }} />
              </motion.span>
              <span className="absolute left-[7px] top-[5px] h-[7px] w-[10px] rotate-[-30deg] rounded-full blur-[1px]" style={{ background: lerp(90, BG, "transparent") }} />
              <span className="absolute inset-0 rounded-full" style={{ boxShadow: `0 -2px 3px ${lerp(35, "black", "transparent")} inset, 0 1px 1px ${lerp(40, BG, "transparent")} inset` }} />
            </motion.div>
          </motion.div>
        </motion.div>
        {!core && (
          <div aria-hidden className="relative mt-5 h-4" style={{ width: 4 * P + 64 }}>
            {SPEEDS.map((v, i) => (
              <span key={v} className={`absolute -translate-x-1/2 font-casa-mono text-[12px] transition-colors duration-[var(--dur-base)] ${i === n + 2 ? "text-casa-fg" : "text-casa-fg-3"}`} style={{ left: `calc(50% + ${(i - 2) * P}px)` }}>
                {v}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
