/*
 * ZONE: pick a time zone by sliding a strip of film under a reader.
 *
 * Collision: a dense index as the whole interface + a microfiche reader, whose
 * window stays still while the film moves and shows what it reads in negative.
 * The list is a native scroller with snap, so a swipe, a wheel and momentum all
 * work without code. Over it sits a second, inverted copy of the list, clipped to
 * the window. Time and offset are live, from Intl, for real IANA zones.
 *
 * v2 (owner: "mais opções de layout tipo número / list e ux de drag vertical"):
 * the film has two cuts, Lista (dense, with the offset) and Número (each row
 * carries its own clock in big numerals, so you compare hours reading down), and
 * a mouse can grab the film and drag it, like a finger already could.
 */
import * as React from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useCoarse, useInView } from "../hooks";
import type { LabComponentMeta } from "../types";

export const meta: LabComponentMeta = {
  kind: "component",
  id: "2026-12-01-fuso-v2",
  date: "2026-12-01",
  title: "Leitor de fuso v2",
  label: "ZONE",
  hint: "drag or scroll the film · Lista / Número",
  hintTouch: "arraste o filme pra cima e pra baixo",
  formula: "i = round(scrollTop / R) · R = 32 | 44 | 56 (número) · edge = min(|v| · 0.012, R) · k 300 · c 40",
  rules: ["one-metaphor", "mono-labels", "formula", "born-in-best-state", "real-ui-purpose", "no-new-deps", "tokens", "reduced-motion", "touch", "only-transform", "mobile-hint", "mobile-no-hover", "mobile-scroll", "mobile-perf"],
  status: "candidate",
  tags: { input: "scroll", family: "typography", intensity: "subtle", response: "snap" },
  rationale: "revisão do dia de 2026-11-05-fuso (aprovado em 07/11 com pedido de ajuste); mantém o estilo da original, lista plana com janela em negativo",
  revisionOf: "2026-11-05-fuso",
  revisionNote: "“mais opções de layout tipo número / list” = um seletor Lista / Número que troca o corte do filme (Lista é a original, densa com o deslocamento; Número dá a cada linha o próprio relógio em numeral grande, pra comparar horas lendo de cima pra baixo); “ux de drag vertical” = o mouse agarra o filme e arrasta, encaixando na cidade ao soltar, como o dedo já fazia.",
  source: {
    title: "Artemii Lebedev. Portfolio '26.",
    url: "https://www.behance.net/gallery/257630935/Artemii-Lebedev-Portfolio-26",
    studio: "Le:mma Studio",
    gallery: "ui-ux",
    refs: ["lab/.refs/2026-11-05-artemii-lebedev-portfolio-26/ref-1.png", "lab/.refs/2026-11-05-artemii-lebedev-portfolio-26/ref-2.png", "lab/.refs/2026-11-05-artemii-lebedev-portfolio-26/ref-3.png"],
  },
  inspiration: "Uma lista densa e monoespaçada é a interface inteira, e uma única linha invertida diz onde você está.",
  sketches: [
    "índice de arquivos com prévia que troca conforme a linha: repete o layout da fonte e não resolve nada que o catálogo não tenha",
    "seletor com máscara que abre ao segurar: segurar está 0/3 no placar e obturador já foi descartado",
  ],
  catalogo: {
    nome: "zone-film",
    titulo: "Leitor de fuso",
    descricao: "Seletor de fuso horário como um filme de microficha sob uma janela em negativo, em duas leituras: lista com o deslocamento ou número com a hora de cada cidade.",
    tags: ["fuso", "horário", "cidade", "relógio", "lista", "seletor"],
    familia: "controles",
    quando: "Escolher o fuso de uma reunião, de um envio agendado ou de um perfil, vendo a hora local de cada cidade.",
    evite: "Listas com todos os fusos IANA (use busca) ou quando só importa o deslocamento UTC.",
  },
};

const ZONES = [
  ["Honolulu", "Pacific/Honolulu"], ["Los Angeles", "America/Los_Angeles"], ["Cidade do México", "America/Mexico_City"],
  ["Nova York", "America/New_York"], ["São Paulo", "America/Sao_Paulo"], ["Lisboa", "Europe/Lisbon"], ["Londres", "Europe/London"],
  ["Berlim", "Europe/Berlin"], ["Lagos", "Africa/Lagos"], ["Joanesburgo", "Africa/Johannesburg"], ["Dubai", "Asia/Dubai"], ["Mumbai", "Asia/Kolkata"],
  ["Bangkok", "Asia/Bangkok"], ["Singapura", "Asia/Singapore"], ["Tóquio", "Asia/Tokyo"], ["Sydney", "Australia/Sydney"], ["Auckland", "Pacific/Auckland"],
].map(([city, tz]) => ({
  city,
  clock: new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }),
  day: new Intl.DateTimeFormat("pt-BR", { timeZone: tz, weekday: "short" }),
  off: new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }),
}));
type Zone = (typeof ZONES)[number];
type Cut = "lista" | "numero";
const START = 4; // São Paulo

/** Minutes east of UTC, from Intl's "GMT-3" / "GMT+5:30" / "GMT". */
function offsetOf(z: Zone, now: Date) {
  const name = z.off.formatToParts(now).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = name.match(/GMT([+-])(\d+)(?::(\d+))?/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : 0;
}
const pad = (n: number) => String(n).padStart(2, "0");
function offsetLabel(min: number) {
  const a = Math.abs(min);
  return `${min < 0 ? "−" : "+"}${pad(Math.floor(a / 60))}${a % 60 ? `:${pad(a % 60)}` : ""}`;
}
function diffLabel(z: Zone, now: Date) {
  const d = (offsetOf(z, now) + now.getTimezoneOffset()) / 60;
  const h = d === 0 ? "sua hora" : `${d > 0 ? "+" : "−"}${String(Math.abs(d)).replace(".", ",")} h`;
  return `${h} · ${z.day.format(now).replace(".", "")}`;
}

function Rows({ now, R, cut, on, selected, onPick }: { now: Date; R: number; cut: Cut; on?: boolean; selected?: number; onPick?: (i: number) => void }) {
  return (
    <>
      {ZONES.map((z, i) => (
        <div
          key={z.city}
          id={on ? undefined : `fuso-${i}`}
          role={on ? undefined : "option"}
          aria-selected={on ? undefined : selected === i}
          onClick={onPick && (() => onPick(i))}
          style={{ height: R }}
          className={`flex snap-center items-center justify-between gap-4 px-3 font-casa-mono text-casa-sm uppercase tabular-nums ${on ? "" : "text-casa-fg-2"}`}
        >
          <span className="truncate">{z.city}</span>
          {cut === "lista" ? (
            <span>{offsetLabel(offsetOf(z, now))}</span>
          ) : (
            <span className="font-casa text-[28px] font-medium leading-none tracking-[-0.03em]">{z.clock.format(now).slice(0, 5)}</span>
          )}
        </div>
      ))}
    </>
  );
}

export default function Fuso({ core = false }: { /** Só o núcleo: o filme com a janela em negativo, sem relógio, seletor nem leitura. */ core?: boolean } = {}) {
  const reduce = useReducedMotion();
  const coarse = useCoarse();
  const [cut, setCut] = React.useState<Cut>("lista");
  const big = cut === "numero" && !core;
  const R = big ? 56 : coarse ? 44 : 32; // a finger needs the taller row; Número needs room for the clock
  const rows = big || coarse ? 5 : 7;
  const H = R * rows;
  const PAD = (R * (rows - 1)) / 2;

  const tile = React.useRef<HTMLDivElement>(null);
  const film = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ y: number; top: number; moved: boolean } | null>(null);
  const inView = useInView(tile);
  const [i, setI] = React.useState(START);
  const [now, setNow] = React.useState(() => new Date());

  const scroll = useMotionValue(START * R);
  const shift = useTransform(scroll, (v) => -v);
  const speed = useSpring(useVelocity(scroll), { stiffness: 300, damping: 40 });
  const stretch = (v: number) => (reduce ? 0 : Math.min(Math.abs(v) * 0.012, R));
  const top = useTransform(speed, (v) => PAD - (v > 0 ? stretch(v) : 0));
  const bottom = useTransform(speed, (v) => PAD - (v < 0 ? stretch(v) : 0));
  const clip = useMotionTemplate`inset(${top}px 4px ${bottom}px 4px round var(--radius-control))`;

  React.useEffect(() => {
    if (!inView) return;
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, [inView]);

  // Row height changes with the pointer and the cut: keep the same city in the window.
  React.useLayoutEffect(() => {
    const el = film.current;
    if (!el) return;
    el.scrollTop = i * R;
    scroll.set(i * R);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [R]);

  const go = (n: number) => {
    const next = Math.max(0, Math.min(ZONES.length - 1, n));
    film.current?.scrollTo({ top: next * R, behavior: reduce ? "auto" : "smooth" });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, PageDown: i + rows, PageUp: i - rows, Home: 0, End: ZONES.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    go(map[e.key]);
  };

  // A mouse grabs the film too: snap off while held, back on at the nearest city on release.
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { y: e.clientY, top: e.currentTarget.scrollTop, moved: false };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dy) > 4) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.scrollSnapType = "none";
    }
    if (d.moved) e.currentTarget.scrollTop = d.top - dy;
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const el = e.currentTarget;
    el.scrollTo({ top: Math.round(el.scrollTop / R) * R, behavior: reduce ? "auto" : "smooth" });
    window.setTimeout(() => (el.style.scrollSnapType = ""), reduce ? 0 : 360);
    const stop = (ev: Event) => ev.stopPropagation(); // a drag is not a tap on the row under it
    el.addEventListener("click", stop, { capture: true, once: true });
    window.setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
  };

  const zone = ZONES[i];
  const [hm, sec] = [zone.clock.format(now).slice(0, 5), zone.clock.format(now).slice(5)];
  const kind = big ? "numero" : "lista";

  return (
    <div ref={tile} className={`flex h-full flex-col gap-4 ${core ? "justify-center" : ""}`}>
      {!core && (
        <div className="flex items-baseline justify-between gap-3 px-1">
          <motion.span
            key={zone.city}
            initial={reduce ? false : { y: 6, opacity: 0.4 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="font-casa text-[clamp(2.5rem,12vw,3.5rem)] font-medium leading-none tracking-[-0.03em] tabular-nums text-casa-fg"
          >
            {hm}
            <span className="text-casa-fg-3">{sec}</span>
          </motion.span>
          <span className="shrink-0 font-casa-mono text-casa-sm tabular-nums text-casa-fg-2">{diffLabel(zone, now)}</span>
        </div>
      )}
      {!core && (
        <div role="radiogroup" aria-label="Layout da lista" className="-my-1 flex gap-1">
          {(["lista", "numero"] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={cut === c}
              onClick={() => setCut(c)}
              className={`h-11 rounded-control px-3 text-[13px] outline-none transition-colors duration-[var(--dur-fast)] focus-visible:[box-shadow:var(--focus)] ${cut === c ? "bg-casa-tile-2 text-casa-fg" : "text-casa-fg-2"}`}
            >
              {c === "lista" ? "Lista" : "Número"}
            </button>
          ))}
        </div>
      )}
      <span className="sr-only" aria-live="polite">{`${zone.city}, ${hm}`}</span>

      <div className="relative overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)]" style={{ height: H }}>
        <div
          ref={film}
          data-lab-target
          role="listbox"
          tabIndex={0}
          aria-label="Fuso horário"
          aria-activedescendant={`fuso-${i}`}
          onKeyDown={onKey}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onScroll={(e) => {
            const t = e.currentTarget.scrollTop;
            scroll.set(t);
            const n = Math.max(0, Math.min(ZONES.length - 1, Math.round(t / R)));
            if (n !== i) setI(n);
          }}
          style={{ height: H, paddingBlock: PAD, touchAction: "pan-y" /* the finger scrolls natively; the handlers are mouse-only */ }}
          className="cursor-grab snap-y snap-mandatory touch-pan-y select-none overflow-y-scroll rounded-control outline-none [scrollbar-width:none] focus-visible:[box-shadow:var(--focus)] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
        >
          <Rows now={now} R={R} cut={kind} selected={i} onPick={go} />
        </div>
        {/* The window: the same film, in negative, moved only by transform. */}
        <motion.div aria-hidden style={{ clipPath: clip }} className="pointer-events-none absolute inset-0 bg-casa-fg text-casa-bg">
          <motion.div style={{ y: shift, paddingBlock: PAD }}>
            <Rows now={now} R={R} cut={kind} on />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
