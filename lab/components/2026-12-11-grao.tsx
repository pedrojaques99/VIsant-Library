/*
 * GRÃO: pick the export quality of an image by dragging across the image itself.
 * Left is coarse, right is sharp: the picture melts into big square pixels or
 * resolves under the finger, the file size runs beside it, and on release the
 * quality snaps to the nearest real step. You see what you lose before you lose it.
 */
import * as React from "react";
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-11-grao",
  date: "2026-12-11",
  title: "Grão",
  label: "GRAO",
  hint: "drag across the image · release to snap",
  hintTouch: "arraste sobre a imagem",
  formula: "s = 4·x/W · b = exp(lerp(ln B⌊s⌋, ln B⌈s⌉, s mod 1)) · B = 32, 16, 8, 3, 1 · solta → round(s) (k 300 c 30)",
  rules: ["one-input", "one-metaphor", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-perf"],
  status: "candidate",
  tags: { input: "drag", family: "optics", intensity: "subtle", response: "snap" },
  rationale: "componente do dia a partir de lunö studio (behance/ui-ux): o pixel grande como linguagem. dia ímpar: interface plana, a imagem e a tipografia fazem tudo, sem objeto. aposta: subtle 14/22, snap 11/17 · exploração: optics 0/2 (nunca com subtle+snap) · drag porque a interação de hoje é scroll.",
  inspiration: "As imagens do estúdio são construídas com pixels grandes que se resolvem em retrato, e o texto põe a ênfase numa palavra só: o grão é linguagem, não defeito.",
  sketches: [
    "Lista das etapas de um projeto em que a etapa atual fica nítida e as outras pixeladas: perdeu porque repete o padrão do Índice (lista rolando com destaque) e o pixel seria só enfeite, não decisão.",
    "Avatar que se resolve à medida que o perfil é preenchido: perdeu porque o gesto é indireto (preencher campos) e o grão não ajuda ninguém a decidir nada.",
  ],
  source: {
    title: "lunö studio | website for design studio",
    url: "https://www.behance.net/gallery/259249681/lunoe-studio-website-for-design-studio",
    studio: "lunö studio",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-11-luno-studio-website-for-design-studio/ref-1.png",
      "lab/.refs/2026-12-11-luno-studio-website-for-design-studio/ref-2.png",
      "lab/.refs/2026-12-11-luno-studio-website-for-design-studio/ref-3.png",
    ],
  },
  catalogo: {
    nome: "export-grain",
    titulo: "Qualidade de exportação",
    descricao: "Escolher a qualidade de uma imagem arrastando sobre ela: a imagem vira pixel grande ou fica nítida sob o dedo, o peso do arquivo acompanha e a escolha trava no passo mais perto.",
    tags: ["exportar", "qualidade", "imagem", "compressão", "tamanho", "arquivo"],
    familia: "controles",
    quando: "Exportar ou enviar uma imagem em que a pessoa troca nitidez por peso: compartilhar, anexar, publicar.",
    evite: "Quando a qualidade não muda nada visível (arquivos vetoriais) ou quando é preciso um número exato de KB.",
  },
};

const Q = [10, 25, 50, 75, 100]; // quality, %
const B = [32, 16, 8, 3, 1]; // block size in source px (480)
const KB = [38, 72, 140, 260, 690];
const SRC = 480;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const block = (s: number) => {
  const i = Math.min(3, Math.floor(s));
  const f = s - i;
  return Math.exp(Math.log(B[i]) * (1 - f) + Math.log(B[i + 1]) * f);
};

/** The picture: an accent field, a lit sphere and "Aa" set huge, so gradients, edges and text are what you lose. */
function paint(c: CanvasRenderingContext2D, el: Element) {
  const v = (n: string) => getComputedStyle(el).getPropertyValue(n).trim();
  c.fillStyle = v("--grao-a");
  c.fillRect(0, 0, SRC, SRC);
  const g = c.createRadialGradient(SRC * 0.62, SRC * 0.2, SRC * 0.02, SRC * 0.7, SRC * 0.32, SRC * 0.26);
  g.addColorStop(0, v("--grao-luz"));
  g.addColorStop(0.55, v("--grao-a"));
  g.addColorStop(1, v("--grao-sombra"));
  c.fillStyle = g;
  c.beginPath();
  c.arc(SRC * 0.7, SRC * 0.32, SRC * 0.24, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = v("--casa-fg");
  c.font = `600 ${SRC * 0.5}px ${v("--font-casa") || "sans-serif"}`;
  c.fillText("Aa", SRC * 0.07, SRC * 0.9);
}

export default function Component({ core = false }: { /** Só o núcleo: a imagem e o gesto, sem peso nem escala. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const wrap = React.useRef<HTMLDivElement>(null);
  const cvs = React.useRef<HTMLCanvasElement>(null);
  const src = React.useRef<HTMLCanvasElement | null>(null);
  const tmp = React.useRef<HTMLCanvasElement | null>(null);
  const raf = React.useRef(0);
  const s = useMotionValue(2);
  const [at, setAt] = React.useState(2);
  const [live, setLive] = React.useState(2); // what the readout shows while dragging

  const draw = React.useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const out = cvs.current;
      if (!out || !wrap.current) return;
      if (!src.current) {
        src.current = document.createElement("canvas");
        src.current.width = src.current.height = SRC;
        tmp.current = document.createElement("canvas");
      }
      paint(src.current.getContext("2d")!, wrap.current);
      const n = Math.max(1, Math.round(SRC / block(clamp(s.get(), 0, 4))));
      const t = tmp.current!;
      t.width = t.height = n;
      const tc = t.getContext("2d")!;
      tc.imageSmoothingEnabled = true;
      tc.drawImage(src.current, 0, 0, n, n);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = out.clientWidth;
      if (out.width !== Math.round(w * dpr)) out.width = out.height = Math.round(w * dpr);
      const oc = out.getContext("2d")!;
      oc.imageSmoothingEnabled = n >= SRC;
      oc.drawImage(t, 0, 0, out.width, out.height);
    });
  }, [s]);

  React.useEffect(() => {
    draw();
    const mo = new MutationObserver(draw); // theme switch repaints with the new tokens
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [draw]);
  useMotionValueEvent(s, "change", (v) => {
    draw();
    setLive(clamp(Math.round(v), 0, 4));
  });

  const settle = (i: number) => {
    setAt(i);
    navigator.vibrate?.(6);
    if (reduce) s.jump(i);
    else animate(s, i, { type: "spring", stiffness: 300, damping: 30 });
  };
  const fromX = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(((e.clientX - r.left) / r.width) * 4.4 - 0.2, 0, 4);
  };
  const dragging = React.useRef(false);

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center [--grao-a:var(--chart-5)] [--grao-luz:var(--casa-bg)] [--grao-sombra:var(--casa-fg)] dark:[--grao-luz:var(--casa-fg)] dark:[--grao-sombra:var(--casa-bg)] ${core ? "px-4" : "gap-4 rounded-tile bg-casa-tile p-5"}`}>
      {!core && (
        <div className="flex w-full max-w-[280px] items-baseline justify-between gap-3">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-casa-fg">Exportar capa</span>
          <span className="font-casa-mono text-[12px] uppercase tracking-[0.16em] text-casa-fg-2">qualidade</span>
        </div>
      )}
      <div ref={wrap} className={`w-full ${core ? "max-w-[220px]" : "max-w-[280px]"}`}>
        <div
          data-lab-target=""
          role="slider"
          tabIndex={0}
          aria-label="Qualidade da imagem"
          aria-valuemin={10}
          aria-valuemax={100}
          aria-valuenow={Q[at]}
          aria-valuetext={`${Q[at]}%, ${KB[at]} KB`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            s.stop();
            s.set(fromX(e));
          }}
          onPointerMove={(e) => {
            if (dragging.current) s.set(fromX(e));
          }}
          onPointerUp={() => {
            dragging.current = false;
            settle(Math.round(s.get()));
          }}
          onPointerCancel={() => {
            dragging.current = false;
            settle(at);
          }}
          onKeyDown={(e) => {
            const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            settle(clamp(at + d, 0, 4));
          }}
          className="relative aspect-square w-full cursor-ew-resize touch-none select-none overflow-hidden rounded-[18px] outline-none focus-visible:[box-shadow:var(--focus)]"
        >
          <canvas ref={cvs} aria-hidden className="block size-full" />
        </div>
      </div>
      {!core && (
        <div className="flex w-full max-w-[280px] items-end justify-between gap-3">
          <span aria-live="polite" className="leading-none text-casa-fg">
            <span className="text-[40px] font-semibold tabular-nums tracking-[-0.04em]">{KB[live]}</span>
            <span className="ml-1 text-[15px] font-medium text-casa-fg-2">KB</span>
          </span>
          <span className="flex gap-2.5 pb-1 text-[13px] tabular-nums">
            {Q.map((q, i) => (
              <span key={q} className={`transition-colors duration-[var(--dur-fast)] ${i === live ? "font-semibold text-casa-fg" : "text-casa-fg-3"}`}>{q}</span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}
