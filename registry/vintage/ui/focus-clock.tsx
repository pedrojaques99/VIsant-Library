"use client";

/**
 * Focus Clock: os quatro relógios de foco do Builder World, fora do jogo.
 *
 * Colhido do Builder World (`app/src/relogios.ts` + o widget `#foco`), onde o
 * relógio é a primeira coisa que se compra com ouro pra si. O cronômetro de mesa
 * veio antes do `TimerDevice` do visant-board, o aparelho da folha de horas.
 * Quatro modelos, um contrato só:
 *
 *   quartz     relógio de pulso de plástico, cúpula bege e LCD de 7 segmentos
 *   wind-up    despertador de corda: ponteiro do ciclo, arco vermelho, campainha
 *   desk       cronômetro de mesa: alumínio, LCD sage, teclas e disco de parar
 *   hourglass  ampulheta de madeira: a areia desce no ritmo do ciclo
 *
 * Decisões que custaram caro no jogo:
 *
 * 1. **O relógio não conta tempo.** Ele desenha `remaining` e `total` que vêm de
 *    fora. Quem dona o tempo (servidor, timer da página) é uma fonte só; um
 *    segundo `setInterval` aqui dentro derivaria do primeiro e o mostrador
 *    mentiria por um segundo de vez em quando.
 * 2. **Tudo o que anda é CSS.** O componente escreve `--fc-p` (0..1 do ciclo) e
 *    `--fc-sg` (segundo do minuto); ponteiro, arco, barra e areia se movem só com
 *    isso. Um re-render por segundo e nenhum laço de quadros.
 * 3. **Luz pisca, não respira.** O ponto REC, o fio de areia e o alarme do LCD
 *    ligam e desligam em degrau (`steps`). Fade de respiração lia como "carregando".
 * 4. **Os dígitos são SVG, não fonte.** O jogo usava a DSEG7; aqui os sete
 *    segmentos são retângulos, então a peça instala sem arquivo de fonte e os
 *    segmentos apagados (o "8" fantasma do LCD) saem de graça.
 * 5. **O fim de ciclo toca uma vez.** A animação de cada modelo é finita e roda
 *    quando `state` vira `done`: o LCD pisca, a campainha bate, a ampulheta vira.
 *    Sem movimento (`prefers-reduced-motion`), nada balança.
 *
 * A paleta é do objeto (latão, madeira, creme), como no resto do kit vintage, e
 * mora em variáveis `--fc-*` no bloco `css` do item: redefina no seu CSS.
 */

import * as React from "react";

import { cn } from "@/lib/utils";

export type FocusClockModel = "quartz" | "wind-up" | "desk" | "hourglass";
export type FocusClockState = "running" | "paused" | "done";
export type FocusClockCycle = 25 | 50;

export interface FocusClockLabels {
  /** Rótulo do botão de levantar (parar o foco). */
  stand?: string;
  /** Rótulo do botão de som. */
  sound?: string;
  /** Etiqueta pequena impressa no LCD. */
  tag?: string;
}

export interface FocusClockProps {
  /** Qual dos quatro relógios desenhar. */
  model?: FocusClockModel;
  /** Segundos que faltam no ciclo. */
  remaining: number;
  /** Duração do ciclo em segundos. Define o progresso do ponteiro, da barra e da areia. */
  total: number;
  /** `running` pisca o segundo; `paused` congela; `done` toca o alarme do modelo uma vez. */
  state?: FocusClockState;
  /** Ciclo marcado nas teclas 25/50. */
  cycle?: FocusClockCycle;
  /** Sem ele, as teclas 25/50 ficam visíveis mas não respondem. */
  onCycleChange?: (cycle: FocusClockCycle) => void;
  /** Som do alarme ligado (o sininho no LCD). */
  sound?: boolean;
  /** Sem ele, o botão de som não responde. */
  onSoundChange?: (sound: boolean) => void;
  /** Botão de levantar: sair do foco. Sem ele, o botão não responde. */
  onStand?: () => void;
  /** Texto gravado na caixa. O padrão é o de cada modelo. */
  engraving?: string;
  labels?: FocusClockLabels;
  /** Largura em px. O desenho é de 250 px e escala inteiro, com os controles. */
  size?: number;
  className?: string;
}

const ENGRAVING: Record<FocusClockModel, string> = {
  quartz: "· QUARTZ · FOCO",
  "wind-up": "CORDA",
  desk: "",
  hourglass: "",
};

const MODEL_NAME: Record<FocusClockModel, string> = {
  quartz: "Relógio de quartzo",
  "wind-up": "Despertador de corda",
  desk: "Cronômetro de mesa",
  hourglass: "Ampulheta",
};

/** "24:59" até 99:59; depois "1:45" (h:mm), como o LCD de quatro dígitos do jogo. */
export function formatFocusTime(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  if (m < 100) return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

/* ── Sete segmentos em grade de 1 unidade: dígito 12×20, dois-pontos 4×20 ── */
const SEG: Record<string, [number, number, number, number]> = {
  a: [2, 0, 8, 2],
  b: [10, 2, 2, 7],
  c: [10, 11, 2, 7],
  d: [2, 18, 8, 2],
  e: [0, 11, 2, 7],
  f: [0, 2, 2, 7],
  g: [2, 9, 8, 2],
};
const DIGIT: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abdeg",
  "3": "abcdg",
  "4": "bcfg",
  "5": "acdfg",
  "6": "acdefg",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
};

function SevenSegment({ text }: { text: string }) {
  // Sempre quatro casas e dois-pontos: "1:45" vira " 1:45", com a casa vazia
  // só de fantasma, como num LCD de verdade.
  const cells = text.padStart(5, " ").split("");
  let x = 0;
  const parts: React.ReactNode[] = [];
  cells.forEach((ch, i) => {
    if (ch === ":") {
      parts.push(
        <g key={i} transform={`translate(${x} 0)`}>
          <rect className="fc-seg-on" x={1} y={5} width={2} height={2} />
          <rect className="fc-seg-on" x={1} y={13} width={2} height={2} />
        </g>,
      );
      x += 4 + 2;
      return;
    }
    const on = DIGIT[ch] ?? "";
    parts.push(
      <g key={i} transform={`translate(${x} 0)`}>
        {Object.entries(SEG).map(([k, [sx, sy, w, h]]) => (
          <rect key={k} className={on.includes(k) ? "fc-seg-on" : "fc-seg-off"} x={sx} y={sy} width={w} height={h} />
        ))}
      </g>,
    );
    x += 12 + 2;
  });
  const width = x - 2;
  return (
    <svg className="fc-digits" viewBox={`0 0 ${width} 20`} style={{ aspectRatio: `${width} / 20` }} shapeRendering="crispEdges" aria-hidden="true">
      {parts}
    </svg>
  );
}

/* ── Arte dos modelos (grade de 2 px, cor chapada). Cores por variável: a peça não carrega hex ── */
const v = (k: string): React.CSSProperties => ({ fill: `var(--fc-${k})` });

function WindUpArt() {
  return (
    <svg className="fc-art" viewBox="0 0 125 118" shapeRendering="crispEdges" aria-hidden="true">
      <g>
        <rect x="30" y="10" width="65" height="3" style={v("brass-dk")} />
        <path d="M14 30 A18 18 0 0 1 46 14 Z" style={v("brass")} />
        <path d="M14 30 A18 18 0 0 1 22 18 L26 22 Z" style={v("brass-lt")} />
        <path d="M111 30 A18 18 0 0 0 79 14 Z" style={v("brass")} />
        <path d="M111 30 A18 18 0 0 0 103 18 L99 22 Z" style={v("brass-dk")} />
        <g className="fc-hammer">
          <rect x="61" y="4" width="3" height="14" style={v("brass-dk")} />
          <rect x="57" y="2" width="11" height="5" style={v("brass")} />
        </g>
      </g>
      <rect x="26" y="100" width="7" height="12" style={v("ink")} transform="rotate(25 29 106)" />
      <rect x="92" y="100" width="7" height="12" style={v("ink")} transform="rotate(-25 96 106)" />
      <rect x="33" y="103" width="59" height="14" style={v("oxide-dk")} />
      <rect x="33" y="103" width="59" height="1" style={v("oxide-lt")} />
      <rect x="33" y="116" width="59" height="1" style={v("ink")} />
      <circle cx="62.5" cy="64" r="45" style={v("oxide-dk")} />
      <circle cx="62.5" cy="62" r="44" style={v("oxide")} />
      <path d="M30 34 A44 44 0 0 1 62 18 L62 21 A41 41 0 0 0 33 36 Z" style={v("oxide-lt")} />
      <circle cx="62.5" cy="64" r="37" style={v("cream-dk")} />
      <circle cx="62.5" cy="64" r="36" style={v("cream")} />
      {Array.from({ length: 60 }, (_, i) => (
        <rect
          key={i}
          x="62"
          y={i % 5 ? 29 : 28}
          width="1"
          height={i % 5 ? 2 : 4}
          style={v("ink")}
          opacity={i % 5 ? 0.5 : undefined}
          transform={`rotate(${i * 6} 62.5 64)`}
        />
      ))}
      <circle
        className="fc-arc"
        cx="62.5"
        cy="64"
        r="31"
        pathLength={100}
        fill="none"
        style={{ stroke: "var(--fc-signal)" }}
        strokeWidth="3"
        transform="rotate(-90 62.5 64)"
      />
      <rect className="fc-hand-cycle" x="61" y="38" width="3" height="27" style={v("ink")} />
      <rect className="fc-hand-sec" x="62" y="33" width="1" height="38" style={v("signal")} />
      <circle cx="62.5" cy="64" r="3" style={v("brass")} />
      <rect x="62" y="63" width="1" height="1" style={v("brass-dk")} />
    </svg>
  );
}

const BULB = "M34 14 H91 V20 L88 28 L82 38 L72 48 L65 55 H60 L53 48 L43 38 L37 28 L34 20 Z";
const FLIP = "matrix(1 0 0 -1 0 113)";

function HourglassArt({ id }: { id: string }) {
  // Os clipPath precisam de id único: duas ampulhetas na mesma página
  // apontariam pro clip da primeira, e a segunda some se a primeira esconder.
  const top = `${id}-top`;
  const bottom = `${id}-bottom`;
  const glass: React.CSSProperties = { stroke: "var(--fc-glass)" };
  return (
    <svg className="fc-art" viewBox="0 0 125 118" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <clipPath id={top}>
          <path d={BULB} />
        </clipPath>
        <clipPath id={bottom}>
          <path d={BULB} transform={FLIP} />
        </clipPath>
      </defs>
      <g className="fc-hg-body">
        <path d={BULB} style={v("glass")} opacity=".16" />
        <path d={BULB} style={v("glass")} opacity=".16" transform={FLIP} />
        <g clipPath={`url(#${top})`}>
          <rect className="fc-sand-top" x="30" y="26" width="65" height="30" style={v("sand")} />
        </g>
        <g clipPath={`url(#${bottom})`}>
          <rect className="fc-sand-bottom" x="30" y="66" width="65" height="33" style={v("sand")} />
          <rect className="fc-sand-bottom" x="30" y="96" width="65" height="3" style={v("sand-dk")} />
        </g>
        <rect className="fc-stream" x="62" y="55" width="1" height="41" style={v("sand")} />
        <path d={BULB} fill="none" style={glass} strokeWidth="1.2" opacity=".75" />
        <path d={BULB} fill="none" style={glass} strokeWidth="1.2" opacity=".75" transform={FLIP} />
        <rect x="40" y="17" width="2" height="8" style={v("glass")} opacity=".35" />
        <rect x="40" y="88" width="2" height="6" style={v("glass")} opacity=".25" />
        <rect x="20" y="4" width="85" height="10" style={v("wood")} />
        <rect x="20" y="4" width="85" height="2" style={v("wood-lt")} />
        <rect x="20" y="12" width="85" height="2" style={v("wood-dk")} />
        <rect x="24" y="14" width="5" height="83" style={v("wood")} />
        <rect x="24" y="14" width="1" height="83" style={v("wood-lt")} />
        <rect x="28" y="14" width="1" height="83" style={v("wood-dk")} />
        <rect x="96" y="14" width="5" height="83" style={v("wood")} />
        <rect x="96" y="14" width="1" height="83" style={v("wood-lt")} />
        <rect x="100" y="14" width="1" height="83" style={v("wood-dk")} />
        <rect x="20" y="97" width="85" height="4" style={v("wood")} />
        <rect x="20" y="97" width="85" height="1" style={v("wood-lt")} />
      </g>
      <rect x="12" y="101" width="101" height="16" style={v("wood")} />
      <rect x="12" y="101" width="101" height="2" style={v("wood-lt")} />
      <rect x="12" y="115" width="101" height="2" style={v("wood-dk")} />
    </svg>
  );
}

/**
 * O aparelho do visant-board em pixel: o degradê da moldura vira três faixas
 * chapadas e os cantos arredondados viram degraus. LCD, teclas e disco são os
 * controles do componente, pintados por cima pelo CSS.
 */
function DeskArt() {
  return (
    <svg className="fc-art" viewBox="0 0 125 75" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M3 0H122V1H123V2H124V3H125V72H124V73H123V74H122V75H3V74H2V73H1V72H0V3H1V2H2V1H3Z" style={v("alu-line")} />
      <path d="M3 1H122V2H123V3H124V72H123V73H122V74H3V73H2V72H1V3H2V2H3Z" style={v("alu")} />
      <rect x="3" y="1" width="119" height="2" style={v("alu-hi")} />
      <rect x="2" y="70" width="121" height="3" style={v("alu-lo")} />
      <path d="M6 4H119V5H120V67H119V68H6V67H5V5H6Z" style={v("alu-edge")} />
      <rect x="6" y="5" width="113" height="62" style={v("alu-body")} />
      <rect x="6" y="61" width="113" height="6" style={v("alu-shade")} />
    </svg>
  );
}

export function FocusClock({
  model = "quartz",
  remaining,
  total,
  state = "running",
  cycle = 25,
  onCycleChange,
  sound = true,
  onSoundChange,
  onStand,
  engraving,
  labels,
  size = 250,
  className,
}: FocusClockProps) {
  const uid = React.useId().replace(/:/g, "");
  const safeTotal = Math.max(1, total);
  const left = Math.min(safeTotal, Math.max(0, remaining));
  const progress = state === "done" ? 1 : 1 - left / safeTotal;
  const elapsed = Math.floor(safeTotal - left);
  const tick = state === "running" && Math.ceil(left) % 2 === 1 ? "odd" : "even";
  const time = formatFocusTime(left);
  const l = { stand: "LEV.", sound: "SOM", tag: "FOCO", ...labels };
  const minutes = Math.ceil(left / 60);

  const style = {
    "--fc-scale": size / 250,
    "--fc-p": progress,
    "--fc-sg": elapsed % 60,
    "--fc-turn": cycle === 50 ? "38deg" : "-38deg",
  } as React.CSSProperties;

  return (
    <section
      className={cn("focus-clock", className)}
      data-model={model}
      data-state={state}
      data-tick={tick}
      style={style}
      aria-label={MODEL_NAME[model]}
    >
      <div className="fc-body">
        <div className="fc-case">
          {model === "wind-up" && <WindUpArt />}
          {model === "desk" && <DeskArt />}
          {model === "hourglass" && <HourglassArt id={`fc${uid}`} />}
          <div className="fc-dome">
            <div className="fc-lcd">
              <SevenSegment text={time} />
              {sound && <i className="fc-bell" aria-hidden="true" />}
              <i className="fc-tag" aria-hidden="true">
                {l.tag}
              </i>
              <div className="fc-cycle" aria-hidden="true">
                <i />
              </div>
            </div>
            <div className="fc-engraving" aria-hidden="true">
              {engraving ?? ENGRAVING[model]}
            </div>
          </div>
          <div className="fc-modes" role="radiogroup" aria-label="Duração do ciclo">
            {([25, 50] as const).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={cycle === c}
                disabled={!onCycleChange}
                onClick={() => onCycleChange?.(c)}
              >
                <b>{c}</b>·
              </button>
            ))}
          </div>
          {/* A coroa é atalho de ponteiro pro mesmo 25/50: o teclado já tem os rádios. */}
          <div
            className="fc-crown"
            aria-hidden="true"
            onClick={() => onCycleChange?.(cycle === 50 ? 25 : 50)}
          >
            <i />
          </div>
          <div className="fc-buttons">
            <label className="fc-key fc-stand">
              {l.stand}
              <button type="button" className="fc-btn" aria-label="Levantar" disabled={!onStand} onClick={onStand} />
            </label>
            <label className="fc-key fc-sound">
              {l.sound}
              <button
                type="button"
                className="fc-btn"
                aria-label="Som do alarme"
                aria-pressed={sound}
                disabled={!onSoundChange}
                onClick={() => onSoundChange?.(!sound)}
              />
            </label>
          </div>
          {/* Leitor de tela ouve o minuto, não cada segundo. */}
          <span className="sr-only" aria-live="polite">
            {state === "done" ? "Ciclo completo" : `${minutes} min para o ciclo`}
          </span>
        </div>
      </div>
    </section>
  );
}

export function QuartzClock(props: Omit<FocusClockProps, "model">) {
  return <FocusClock {...props} model="quartz" />;
}
export function WindUpClock(props: Omit<FocusClockProps, "model">) {
  return <FocusClock {...props} model="wind-up" />;
}
export function DeskTimer(props: Omit<FocusClockProps, "model">) {
  return <FocusClock {...props} model="desk" />;
}
export function HourglassClock(props: Omit<FocusClockProps, "model">) {
  return <FocusClock {...props} model="hourglass" />;
}
