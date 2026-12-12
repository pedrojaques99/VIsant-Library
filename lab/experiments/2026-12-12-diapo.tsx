/*
 * DIAPO: the cover of an album, picked the way slides were looked at. Scroll (or
 * drag) and the strip of mounted slides feeds through a green enamel viewer: the
 * mount blocks the lamp as it passes, the next slide clicks into the gate and the
 * light comes back through it. Whatever is lit in the viewer is the cover.
 */
import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { LabMeta } from "../types";

export const meta: LabMeta = {
  id: "2026-12-12-diapo",
  date: "2026-12-12",
  title: "Diapositivo",
  label: "DIAPO",
  hint: "scroll to pick the cover",
  hintTouch: "puxe e escolha a capa",
  formula: "p = scrollTop / 82 · lâmpada = 1 − 1.9·|p − round p| · visor y = −151p",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "tactile-object", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "small", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "light", intensity: "subtle", response: "snap" },
  rationale: "aposta: scroll 8/10, subtle 23/36, snap 21/30 · exploração: light 5/7 · dia par: objeto físico (visor de slides esmaltado, moldura de papel, luz atravessando o filme)",
  catalogo: {
    nome: "slide-viewer",
    titulo: "Visor de slides",
    descricao: "Escolher a capa de um álbum passando os slides por um visor iluminado: a moldura corta a luz no caminho, o próximo slide encaixa e acende.",
    tags: ["foto", "capa", "álbum", "slide", "galeria", "rolagem"],
    familia: "controles",
    quando: "Escolher uma imagem entre poucas (capa, avatar, foto de destaque) vendo uma grande por vez.",
    evite: "Galerias com dezenas de fotos ou quando é preciso comparar duas imagens lado a lado.",
  },
};

const T = 82; // one slide of scroll, px
const [W, H] = [196, 131]; // the gate, 3:2
const PITCH = H + 20; // the black frame between two pictures
// [name, sky top, sky bottom, sun x y r, sun, far ridge, near ridge, far d, near d]
const PHOTOS = [
  ["Praia às seis", "0.55 0.13 285", "0.82 0.14 55", 38, 23, 5, "0.94 0.11 85", "0.5 0.12 320", "0.3 0.09 290", "M0 27H60V40H0Z", "M0 36Q18 30 34 35T60 33V40H0Z"],
  ["Serra cedo", "0.78 0.07 225", "0.95 0.04 95", 16, 11, 3, "0.99 0.04 95", "0.62 0.07 225", "0.36 0.07 200", "M0 27L11 17L20 24L33 11L46 23L54 18L60 22V40H0Z", "M0 34L14 26L27 33L42 25L60 34V40H0Z"],
  ["Duna", "0.66 0.11 235", "0.86 0.06 215", 47, 9, 3.4, "0.98 0.06 95", "0.77 0.12 65", "0.6 0.14 48", "M0 28Q20 12 36 24T60 22V40H0Z", "M0 33Q12 25 30 33Q44 39 60 29V40H0Z"],
  ["Lua na represa", "0.2 0.07 270", "0.42 0.1 255", 43, 10, 3.6, "0.95 0.03 95", "0.27 0.07 260", "0.15 0.05 265", "M0 25L12 20L24 24L38 18L60 25V40H0Z", "M0 31H60V40H0Z"],
  ["Campo aberto", "0.7 0.12 240", "0.93 0.05 200", 12, 9, 3, "0.99 0.03 95", "0.66 0.13 135", "0.48 0.12 145", "M0 25Q22 18 60 26V40H0Z", "M0 34Q30 24 60 31V40H0Z"],
] as const;
const N = PHOTOS.length;
const ENAMEL = "linear-gradient(176deg, oklch(0.56 0.085 168), oklch(0.43 0.075 170) 12%, oklch(0.36 0.065 172) 64%, oklch(0.25 0.05 174))";
const MOUNT = "linear-gradient(176deg, oklch(0.97 0.015 85), oklch(0.9 0.03 80))";
const clamp = (v: number) => Math.max(0, Math.min(N - 1, v));

const Photo = ({ i }: { i: number }) => {
  const [, a, b, x, y, r, sun, f1, f2, d1, d2] = PHOTOS[i];
  return (
    <svg aria-hidden viewBox="0 0 60 40" preserveAspectRatio="none" style={{ background: `linear-gradient(180deg, oklch(${a}), oklch(${b}) 68%)` }} className="block h-full w-full">
      <circle cx={x} cy={y} r={r * 2.1} fill={`oklch(${sun})`} opacity={0.22} />
      <circle cx={x} cy={y} r={r} fill={`oklch(${sun})`} />
      <path d={d1} fill={`oklch(${f1})`} />
      <path d={d2} fill={`oklch(${f2})`} />
    </svg>
  );
};

const Halo = ({ i, p }: { i: number; p: MotionValue<number> }) => {
  const opacity = useTransform(p, (v) => 0.5 * Math.max(0, 1 - 1.9 * Math.abs(v - i)));
  return <motion.span aria-hidden style={{ opacity, background: `radial-gradient(closest-side, oklch(${PHOTOS[i][2]}), transparent)` }} className="absolute -inset-x-6 -inset-y-2" />;
};

export default function Experiment({ core = false }: { /** Só o núcleo: o visor e os slides, sem o cartão em volta. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ y: number; top: number; moved: boolean } | null>(null);
  const run = React.useRef<ReturnType<typeof animate> | null>(null);
  const [at, setAt] = React.useState(1);
  const p = useMotionValue(1);
  const strip = useTransform(p, (v) => -v * T);
  const film = useTransform(p, (v) => -v * PITCH);
  const dark = useTransform(p, (v) => Math.min(0.94, 1.9 * Math.abs(v - Math.round(v))));

  React.useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = T; // born on the second slide, one above and one below
  }, []);

  const go = (i: number) => box.current?.scrollTo({ top: clamp(i) * T, behavior: reduce ? "auto" : "smooth" });
  const drop = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    const el = e.currentTarget;
    if (d?.moved) {
      const to = clamp(Math.round(el.scrollTop / T)) * T;
      const end = () => void (el.style.scrollSnapType = ""); // native snap takes over again once it has clicked in
      run.current = animate(el.scrollTop, to, { ...(reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }), onUpdate: (v) => (el.scrollTop = v), onComplete: end });
    } else if (d) {
      const r = el.getBoundingClientRect();
      const s = (e.clientY - r.top) / r.height;
      if (s < 0.22 || s > 0.78) go(at + (s > 0.5 ? 1 : -1)); // a click on the slide that waits outside
    }
  };

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center ${core ? "" : "rounded-tile bg-casa-tile px-4"}`}>
      <div className="relative isolate h-[240px] w-[244px] shrink-0">
        {PHOTOS.map((_, i) => <Halo key={i} i={i} p={p} />)}
        {/* the mounted slides, in and out of the slot */}
        <div aria-hidden className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(180deg,oklch(0_0_0/0.35),black_14%,black_86%,oklch(0_0_0/0.35))]">
          <motion.div style={{ y: strip, top: 120 - 35 }} className="absolute inset-x-0">
            {PHOTOS.map((_, i) => (
              <div key={i} style={{ top: i * T, background: MOUNT }} className="absolute left-1/2 h-[70px] w-[104px] -translate-x-1/2 rounded-[7px] p-[10px_16px] [box-shadow:inset_0_1px_0_oklch(1_0_0/0.8),0_0_0_1px_oklch(0.55_0.03_80/0.28),0_6px_10px_-4px_oklch(0_0_0/0.5)]">
                <div className="h-full overflow-hidden rounded-[3px] brightness-[0.62] [box-shadow:0_0_0_1px_oklch(0.6_0.03_80/0.5)]"><Photo i={i} /></div>
              </div>
            ))}
          </motion.div>
        </div>
        {/* the viewer: enamel body, black gate, the film lit from behind, the lens */}
        <div className="absolute inset-x-0 top-[33px] h-[174px] rounded-[40px] p-[21.5px_24px] [box-shadow:inset_0_1.5px_0_oklch(1_0_0/0.35),inset_0_-3px_6px_oklch(0_0_0/0.35),0_20px_28px_-14px_oklch(0_0_0/0.55),0_2px_3px_oklch(0_0_0/0.35)]" style={{ background: ENAMEL }}>
          <div style={{ height: H, width: W }} className="relative overflow-hidden rounded-[20px] bg-[oklch(0.09_0.01_170)] [box-shadow:0_0_0_5px_oklch(0.15_0.02_172),0_6px_0_1px_oklch(1_0_0/0.14)]">
            <motion.div style={{ y: film }} className="absolute inset-x-0 top-0 will-change-transform">
              {PHOTOS.map((_, i) => (
                <div key={i} style={{ top: i * PITCH, height: H }} className="absolute inset-x-0"><Photo i={i} /></div>
              ))}
            </motion.div>
            <motion.span style={{ opacity: dark }} className="absolute inset-0 bg-[oklch(0.07_0.01_170)]" />
            <span className="absolute inset-0 rounded-[20px] [background:radial-gradient(120%_90%_at_50%_45%,transparent_55%,oklch(0_0_0/0.42)),linear-gradient(158deg,oklch(1_0_0/0.26),transparent_30%)] [box-shadow:inset_0_3px_8px_oklch(0_0_0/0.55)]" />
          </div>
        </div>
        {/* the native scroller on top is the only thing the hand touches */}
        <div
          ref={box}
          data-lab-target=""
          role="slider"
          tabIndex={0}
          aria-label="Foto de capa"
          aria-valuemin={1}
          aria-valuemax={N}
          aria-valuenow={at + 1}
          aria-valuetext={PHOTOS[at][0]}
          onScroll={(e) => {
            const v = clamp(e.currentTarget.scrollTop / T);
            p.set(v);
            if (Math.round(v) === at) return;
            setAt(Math.round(v));
            navigator.vibrate?.(5);
          }}
          onPointerDown={(e) => {
            run.current?.stop();
            drag.current = { y: e.clientY, top: e.currentTarget.scrollTop, moved: false };
            if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || e.pointerType !== "mouse" || (!d.moved && Math.abs(e.clientY - d.y) < 4)) return;
            d.moved = true;
            e.currentTarget.style.scrollSnapType = "none"; // the mouse pulls the strip freely, the click comes on release
            e.currentTarget.scrollTop = d.top + d.y - e.clientY;
          }}
          onPointerUp={drop}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            go(at + d);
          }}
          style={{ touchAction: "pan-y" }}
          className="absolute inset-0 z-10 cursor-grab snap-y snap-mandatory overflow-y-scroll rounded-[40px] outline-none [scrollbar-width:none] active:cursor-grabbing focus-visible:[box-shadow:var(--focus)] [&::-webkit-scrollbar]:hidden"
        >
          {PHOTOS.map((f, i) => <span key={f[0]} style={{ height: i === N - 1 ? 240 : T }} className="block snap-start" />)}
        </div>
      </div>
    </div>
  );
}
