/*
 * CARTAZ: pick the hour you arrive at an event, set like a poster. Each hour
 * is a flat column as tall as the tickets it still has, so the strip is the
 * availability chart and the picker at once; a sold-out hour is only a line
 * and the pointer skips it. The chosen hour rides on its column in heavy type,
 * and on the full page it is also the headline.
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { LabComponentMeta } from "../types";
import { useIdle } from "../hooks";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-13-cartaz",
  date: "2026-12-13",
  title: "Cartaz",
  label: "CARTAZ",
  hint: "point at an hour · click to book it",
  hintTouch: "arraste pelas horas e solte",
  formula: "i = ⌊x / W · 9⌋ · h_i = vagas_i / 40 · vagas 0 → vizinho livre · x̂ = spring(i·W/9, k 420 c 32)",
  rules: ["one-input", "mono-labels", "formula", "born-in-best-state", "core-in-grid", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-idle", "mobile-perf"],
  status: "candidate",
  tags: { input: "pointer", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "componente do dia a partir de Frakas Design (behance/ui-ux): o dado prático vira manchete. dia ímpar: interface plana, colunas de cor chapada e tipo pesado, sem objeto. aposta: pointer 9/12, typography 8/11, subtle 23/36, snap 21/30 · pointer porque a interação de hoje é scroll.",
  inspiration: "O site trata data, hora e endereço como manchete: o dado prático vem em grotesca pesada com entrelinha colada, sobre blocos de cor chapada, e vira o cartaz.",
  sketches: [
    "Data do evento como cartaz que você rola dia a dia: perdeu porque rolar já é a interação de hoje (Voz) e um dia por vez esconde quais estão cheios.",
    "Planta do auditório com setores em cor chapada pra escolher o lugar: perdeu porque não cabe legível num cartão de 235px no celular e encosta no Bilhete e no Canhoto.",
  ],
  source: {
    title: "AMACI WEBSITE - Frakas Design",
    url: "https://www.behance.net/gallery/257138865/AMACI-WEBSITE",
    studio: "Frakas Design",
    gallery: "ui-ux",
    refs: [
      "lab/.refs/2026-12-13-amaci-website-frakas-design/ref-1.png",
      "lab/.refs/2026-12-13-amaci-website-frakas-design/ref-2.png",
      "lab/.refs/2026-12-13-amaci-website-frakas-design/ref-3.png",
    ],
  },
  catalogo: {
    nome: "slot-poster",
    titulo: "Horário de entrada",
    descricao: "Escolher a hora de entrada numa faixa de colunas chapadas, cada uma da altura das vagas que restam; hora esgotada vira só uma linha e a hora escolhida aparece em tipo pesado, como cartaz.",
    tags: ["horário", "agendamento", "ingresso", "vagas", "reserva", "disponibilidade"],
    familia: "controles",
    quando: "Reserva com horário fixo e lotação: visita a museu, aula, sessão, retirada de pedido, consulta.",
    evite: "Mais de doze horários num dia ou quando a lotação não importa (um seletor de hora comum basta).",
  },
};

const VAGAS = [12, 30, 26, 0, 8, 34, 20, 4, 16];
const N = VAGAS.length;
const CAP = 40;
const START = 5;
const hh = (i: number) => `${10 + i}:00`;
const free = (i: number, dir = 1) => {
  for (let d = 0; d < N; d++) for (const s of dir > 0 ? [1, -1] : [-1, 1]) {
    const k = i + d * s;
    if (k >= 0 && k < N && VAGAS[k] > 0) return k;
  }
  return i;
};
const SNAP = { stiffness: 420, damping: 32 };

export default function Cartaz({ core = false }: { /** Só o núcleo: a faixa de colunas e a hora que anda nela. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const strip = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState(START); // what the pointer shows
  const [booked, setBooked] = React.useState(START); // what was chosen
  const [down, setDown] = React.useState(false);
  const x = useSpring(START, SNAP);
  const rideX = useTransform(x, (v) => `${v * 100}%`);
  const [ok, setOk] = React.useState(false);
  const H = core ? 132 : 92;

  const show = (i: number) => {
    setAt(i);
    if (reduce) x.jump(i);
    else x.set(i);
  };
  const pick = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return free(Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) / r.width) * N))), e.movementX < 0 ? -1 : 1);
  };
  const book = (i: number) => {
    show(i);
    setBooked(i);
    setOk(false);
    navigator.vibrate?.(6);
  };
  // a phone never hovers: while untouched, the pointer wanders to a neighbour and comes back
  const poke = useIdle(strip, () => {
    const k = free(booked + (Math.random() < 0.5 ? -2 : 2));
    show(k);
    window.setTimeout(() => show(booked), 900);
  });

  return (
    <div className={`flex h-full w-full flex-col justify-center [--cor:var(--chart-2)] ${core ? "px-6" : "gap-4 rounded-tile bg-casa-tile px-6 py-6"}`}>
      {!core && (
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-casa-fg-2">Entrada · sábado, 13</span>
          <div className="relative h-[60px] overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={at}
                initial={reduce ? false : { y: "70%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "-70%", opacity: 0 }}
                transition={{ type: "spring", ...SNAP }}
                className="absolute left-0 top-0 text-[56px] font-extrabold leading-none tracking-[-0.055em] tabular-nums text-casa-fg"
              >
                {hh(at)}
              </motion.span>
            </AnimatePresence>
          </div>
          <span className="text-[13px] text-casa-fg-2">{`${VAGAS[at]} vagas`}</span>
        </div>
      )}
      <div
        ref={strip}
        data-lab-target=""
        role="slider"
        tabIndex={0}
        aria-label="Horário de entrada"
        aria-valuemin={10}
        aria-valuemax={10 + N - 1}
        aria-valuenow={10 + booked}
        aria-valuetext={`${hh(booked)}, ${VAGAS[booked]} vagas`}
        onPointerDown={(e) => {
          poke();
          if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
          setDown(true);
          show(pick(e));
        }}
        onPointerMove={(e) => {
          poke();
          if (e.pointerType === "mouse" || down) show(pick(e));
        }}
        onPointerUp={(e) => {
          setDown(false);
          book(pick(e));
        }}
        onPointerCancel={() => {
          setDown(false);
          show(booked);
        }}
        onBlur={() => show(booked)}
        onKeyDown={(e) => {
          const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          poke();
          let k = booked + d;
          while (k > 0 && k < N - 1 && VAGAS[k] === 0) k += d;
          if (k >= 0 && k < N && VAGAS[k] > 0) book(k);
        }}
        className="relative w-full cursor-pointer touch-none select-none rounded-[6px] outline-none focus-visible:[box-shadow:var(--focus)]"
        style={{ height: H + 34 }}
      >
        {/* the hour rides on its column: its width is one column, so x in % is columns */}
        <motion.span
          aria-hidden
          style={{ x: reduce ? `${at * 100}%` : rideX, width: `${100 / N}%` }}
          initial={false}
          animate={{ y: -(Math.max(VAGAS[at - 1] ?? 0, VAGAS[at], VAGAS[at + 1] ?? 0) / CAP) * H * 1.04 - 10 }} // clears its neighbours
          transition={reduce ? { duration: 0 } : { type: "spring", ...SNAP }}
          className="pointer-events-none absolute bottom-0 left-0 z-10 flex justify-center"
        >
          <span className="whitespace-nowrap text-[22px] font-extrabold leading-none tracking-[-0.05em] tabular-nums text-casa-fg">{`${10 + at}h`}</span>
        </motion.span>
        <div aria-hidden className="absolute inset-x-0 bottom-0 flex items-end gap-[3px]" style={{ height: H }}>
          {VAGAS.map((v, i) => (
            <span key={i} className="relative flex h-full flex-1 items-end">
              {v === 0 ? (
                <span className="block h-[2px] w-full rounded-full bg-casa-fg-3 opacity-60" />
              ) : (
                <motion.span
                  initial={false}
                  animate={{ scaleY: i === at ? 1.04 : 1 }}
                  transition={reduce ? { duration: 0 } : { type: "spring", ...SNAP }}
                  style={{ height: `${Math.max(10, (v / CAP) * 100)}%`, transformOrigin: "bottom" }}
                  className={`block w-full rounded-t-[5px] transition-colors duration-[var(--dur-base)] ${i === booked ? "bg-[var(--cor)]" : i === at ? "bg-[color-mix(in_srgb,var(--cor)_45%,var(--casa-tile-2))]" : "bg-casa-tile-2"}`}
                />
              )}
            </span>
          ))}
        </div>
      </div>
      {!core && (
        <button
          type="button"
          onClick={() => setOk(true)}
          className="self-start rounded-[8px] bg-casa-fg px-4 py-2.5 text-[14px] font-semibold tracking-[-0.01em] text-casa-bg outline-none focus-visible:[box-shadow:var(--focus)]"
        >
          {ok ? `Reservado · ${hh(booked)}` : `Reservar ${hh(booked)}`}
        </button>
      )}
      <span className="sr-only" aria-live="polite">{`Escolhido ${hh(booked)}, ${VAGAS[booked]} vagas`}</span>
    </div>
  );
}
