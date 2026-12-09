import * as React from "react";
import type { TimelineState } from "@xzdarcy/react-timeline-editor";
import type { Clock } from "./clock";
import { rulerScale } from "./ruler";

// O estado de vista da timeline: zoom, px por segundo, régua, rolagem e a âncora do zoom. Fica num
// hook (e não dentro do componente) porque quem usa precisa dele fora da timeline: o play rola a
// vista, a tira de quadros mede pelo px por segundo, o slider de zoom mora numa barra.

export interface UseMediaTimelineOptions {
  /** Duração do filme (s). */
  duration: number;
  /** O relógio do play: o zoom sem ponteiro ancora na agulha. */
  clock: Clock;
  /** Folga à esquerda do tempo zero (px). */
  startLeft?: number;
  /** Mínimo de px por segundo, mesmo com o zoom de caber (piso de segurança, não de uso). */
  minPxPerSecond?: number;
  /** Zoom 1 = o filme inteiro cabe; abaixo de 1 o filme encolhe além da tela, como no Premiere. */
  minZoom?: number;
  /** Teto do zoom em vezes; o de verdade é o maior entre ele e o que chega a `maxPxPerSecond` (filme longo). */
  maxZoom?: number;
  /** Quanto mais perto se chega, em px por segundo (600 = 20 px por quadro a 30 fps). */
  maxPxPerSecond?: number;
  fps?: number;
  /** Quanto o gesto espera depois do último passo para aplicar a escala (ms). */
  settleMs?: number;
}

export type MediaTimelineController = ReturnType<typeof useMediaTimeline>;

export function useMediaTimeline({ duration, clock, startLeft = 12, minPxPerSecond = 0.02, minZoom = 0.25, maxZoom: tetoDoZoom = 48, maxPxPerSecond = 600, fps = 30, settleMs = 140 }: UseMediaTimelineOptions) {
  const total = duration || 1;
  const timeline = React.useRef<TimelineState>(null);
  const box = React.useRef<HTMLDivElement | null>(null);
  // A caixa avisa quando monta: a timeline costuma aparecer depois (projeto carregando), e o efeito
  // da largura e do Ctrl+roda, que rodava uma vez só, ficava sem elemento para sempre.
  const [boxEl, setBoxEl] = React.useState<HTMLDivElement | null>(null);
  const ligarBox = React.useCallback((el: HTMLDivElement | null) => { box.current = el; setBoxEl(el); }, []);
  const scrollLeft = React.useRef(0);
  const scrollTop = React.useRef(0);
  const anchor = React.useRef<{ t: number; x: number } | null>(null);
  const [width, setWidth] = React.useState(1200);
  const [zoom, setZoom] = React.useState(1);
  const maxZoom = Math.max(tetoDoZoom, maxPxPerSecond / ((width - 40) / total));
  const pxPerSecond = Math.max(minPxPerSecond, ((width - 40) / total) * zoom);
  const ppsRef = React.useRef(pxPerSecond);
  ppsRef.current = pxPerSecond;
  const widthRef = React.useRef(width);
  widthRef.current = width;
  const zoomRef = React.useRef(zoom);
  zoomRef.current = zoom;
  // afastado além do "caber tudo": a vista cobre mais tempo que a música, e a régua vai junto
  const vista = total / Math.min(1, zoom);
  const ruler = rulerScale(pxPerSecond, vista, fps);
  const ppsAt = (z: number) => Math.max(minPxPerSecond, ((widthRef.current - 40) / total) * z);
  const setScroll = (x: number) => timeline.current?.setScrollLeft(Math.max(0, x));

  // Depois do zoom, rola para o tempo da âncora voltar ao mesmo x (mouse, agulha ou meio).
  React.useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
    anchor.current = null;
    setScroll(startLeft + a.t * pxPerSecond - a.x);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pxPerSecond]);

  // Zoom em gesto: a escala de verdade entra a cada quadro (no máximo um render por quadro), em
  // volta da âncora. Antes esticava por `transform` e só redesenhava no fim, o que deformava
  // régua, textos e clipes durante o gesto. A âncora (t, x) vale pro gesto inteiro e some
  // `settleMs` depois do último passo.
  const gesture = React.useRef<{ target: number; t: number; x: number; timer: number; raf: number } | null>(null);
  const gestureZoom = (z: number, at: { t: number; x: number }) => {
    const g = gesture.current ?? { target: zoomRef.current, ...at, timer: 0, raf: 0 };
    g.target = Math.max(minZoom, Math.min(maxZoom, z));
    gesture.current = g;
    if (!g.raf) g.raf = requestAnimationFrame(() => {
      g.raf = 0;
      if (Math.abs(ppsAt(g.target) - ppsRef.current) < 0.01 && g.target === zoomRef.current) return;
      anchor.current = { t: g.t, x: g.x };
      setZoom(g.target);
    });
    window.clearTimeout(g.timer);
    g.timer = window.setTimeout(() => { if (gesture.current === g) gesture.current = null; }, settleMs);
  };
  const gestureRef = React.useRef(gestureZoom);
  gestureRef.current = gestureZoom;
  /** O zoom para onde o gesto está indo (ou o atual): teclas e roda somam sobre ele. */
  // Parte da escala que se vê: com o mínimo de px por segundo segurando a vista (faixa longa no
  // "caber tudo"), o zoom interno ficava abaixo dele e vários toques de + não mudavam nada.
  const zoomTarget = () => gesture.current?.target ?? Math.max(zoomRef.current, ppsRef.current / Math.max(1e-6, (widthRef.current - 40) / total));
  const zoomTargetRef = React.useRef(zoomTarget);
  zoomTargetRef.current = zoomTarget;
  /** Zoom em volta do x (px na vista); sem x, em volta da agulha (ou do meio, se ela está fora). */
  const zoomTo = (z: number, x?: number) => {
    const now = clock.get();
    const xA = startLeft + now * ppsRef.current - scrollLeft.current;
    gestureZoom(z, x !== undefined
      ? { t: (x + scrollLeft.current - startLeft) / ppsRef.current, x }
      : { t: now, x: xA >= 0 && xA <= widthRef.current ? xA : widthRef.current / 2 });
  };
  const fit = () => { anchor.current = { t: 0, x: startLeft }; setZoom(1); setScroll(0); };

  // Largura da área e Ctrl+roda (zoom em volta do mouse; listener não passivo para segurar o zoom
  // da página).
  React.useEffect(() => {
    const el = boxEl;
    if (!el) return;
    const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    o.observe(el);
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const x = e.clientX - el.getBoundingClientRect().left;
      gestureRef.current(zoomTargetRef.current() * (e.deltaY < 0 ? 1.15 : 1 / 1.15), { t: (x + scrollLeft.current - startLeft) / ppsRef.current, x });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { o.disconnect(); el.removeEventListener("wheel", wheel); };
  }, [startLeft, boxEl]);

  /** A agulha nunca some: saiu da vista, a timeline vira a página (como nos editores de vídeo). */
  const reveal = React.useCallback((t: number) => {
    const x = startLeft + t * ppsRef.current, left = scrollLeft.current, w = widthRef.current;
    if (x < left) setScroll(x - w * 0.85);
    else if (x > left + w - 16) setScroll(x - w * 0.15);
  }, [startLeft]);
  /** No play: a vista segue a agulha quando ela chega perto da borda. */
  const follow = React.useCallback((t: number) => {
    const x = startLeft + t * ppsRef.current;
    if (x > scrollLeft.current + widthRef.current - 80 || x < scrollLeft.current) setScroll(x - 80);
  }, [startLeft]);
  /** O tempo (s) num x da vista, dentro do filme. */
  const timeAtX = (x: number) => Math.max(0, Math.min(total, (x + scrollLeft.current - startLeft) / ppsRef.current));

  return {
    duration: vista, startLeft, fps, minZoom, maxZoom,
    zoom, zoomTo, zoomTarget, fit, pxPerSecond, ruler, width,
    reveal, follow, timeAtX, setScroll,
    /** Refs que a timeline preenche: quem usa lê, não escreve. */
    timeline, box, ligarBox, scrollLeft, scrollTop, anchor,
  };
}
