"use client";

import * as React from "react";
import type { TimelineAction, TimelineRow } from "@xzdarcy/timeline-engine";
import "@xzdarcy/react-timeline-editor/dist/react-timeline-editor.css";
import { cn } from "@/lib/utils";
import type { Clock } from "./clock";
import { Overlay, RULER_HEIGHT, TRACKS_TOP, type OverlayHandle } from "./overlay";
import { rulerLabel, snapTo, timecode } from "./ruler";
import { TrackHeaders, type TrackHeader, type TrackHeaderLabels, type TrackState } from "./track-headers";
import type { MediaTimelineController } from "./use-media-timeline";
import { VisibleTimeline } from "./window";

// Timeline de mídia (som, vídeo, legenda, nota) no nível de uma ferramenta de edição: régua que
// vira quadros de perto, agulha com scrub e ímã, seleção por área, navalha, HUD do arrasto,
// cabeçalhos de faixa (renomear, grupos, esconder, calar, solo, travar), zoom em gesto e só os
// clipes à vista no DOM. Não sabe de onde vêm os dados nem de API: faixas e clipes entram por
// props, o desenho de cada clipe é de quem usa (`renderClip`) e toda mudança sai por callback.
// Arrastar e aparar são da lib `@xzdarcy/react-timeline-editor`; o resto é camada por cima.

export interface MediaClip {
  id: string;
  start: number;
  end: number;
  /** Tipo livre (som, vídeo, nota): vai para o `renderClip` e para a classe da lib. */
  kind?: string;
  /** Nome para a dica do clipe estreito (sem nome, sem dica). */
  name?: string;
  movable?: boolean;
  resizable?: boolean;
  /** Selecionado (ou passe `selected` na timeline: trocar a seleção por lá não redesenha clipe). */
  selected?: boolean;
  /** A seleção por área e a navalha pegam este clipe (padrão: sim). */
  selectable?: boolean;
  /** Limites de arrasto (s). */
  min?: number;
  max?: number;
  /** Limites só do aparar (s), separados do arrasto: a borda para onde o material acaba (o começo e o
   *  fim do arquivo de um vídeo), como no Premiere, e o clipe continua livre para andar. */
  trim?: { min?: number; max?: number };
}

export interface MediaTrack extends Omit<TrackHeader, "height"> {
  height?: number;
  /** Os clipes. Mantenha o mesmo array enquanto nada mudar: a timeline só redesenha a faixa
   *  cujo array mudou. */
  clips: MediaClip[];
  /** Travada: não arrasta, não apara, a área e a navalha passam por cima. */
  locked?: boolean;
  /** Calada (mudo, ou fora do solo): os clipes ficam apagados, ainda editáveis. */
  muted?: boolean;
}

export interface ClipChange {
  clip: MediaClip; track: string; start: number; end: number;
  /** Arrasto (onMove): solto abaixo da última faixa, pede uma faixa nova (`track` é a de origem). */
  newTrack?: boolean;
  /** Arrasto (onMove) com Alt: copiar em vez de mover. */
  copy?: boolean;
}

export interface MediaTimelineProps {
  /** O estado de vista, de `useMediaTimeline`. */
  controller: MediaTimelineController;
  tracks: MediaTrack[];
  clock: Clock;
  /** Os clipes selecionados (ids). Marca no DOM (`.mt-clip[data-selected]`), sem redesenhar os
   *  clipes: com 300 clipes, cada troca de seleção pelos dados redesenhava todos, duas vezes. */
  selected?: ReadonlySet<string>;
  /** Mantenha a mesma função enquanto o desenho não muda (`useCallback`): uma função nova
   *  redesenha todos os clipes. */
  /** `px`: largura do clipe agora; `pps`: px por segundo. Desenhe o conteúdo com largura fixa
   *  (duração × pps) e deslocado por `var(--mt-trim)`: aparar só recorta, não estica. */
  renderClip: (clip: MediaClip, track: string, info: { px: number; pps: number }) => React.ReactNode;
  /** Altura padrão de uma faixa (px). */
  trackHeight?: number;
  tool?: "select" | "razor";
  /** Ímã: a agulha, a navalha e o arrasto grudam nos pontos (começos e fins, marcas). */
  snap?: boolean;
  snapPoints?: number[];
  /** Distância do ímã (px). */
  snapPx?: number;
  formatTime?: (t: number) => string;
  /** Estado dos botões de cada faixa (solo, calar, travar). */
  trackState?: (id: string) => TrackState;
  selectedTracks?: Set<string>;
  editingTrack?: string | null;
  headerLabels?: Partial<TrackHeaderLabels>;
  onTrackEdit?: (id: string | null) => void;
  onTrackRename?: (id: string, name: string) => void;
  onTrackSelect?: (id: string, additive: boolean) => void;
  onTrackLock?: (id: string) => void;
  onTrackMute?: (id: string) => void;
  onTrackSolo?: (id: string) => void;
  onTrackCollapse?: (id: string) => void;
  onTrackHide?: (id: string) => void;
  /** Itens a mais no menu de botão direito da linha (ver `TrackMenuItem`). */
  trackMenuExtra?: (id: string) => React.ReactNode;
  onTrackDelete?: (id: string) => void;
  onMove?: (c: ClipChange) => void;
  onResize?: (c: ClipChange & { edge: "left" | "right" }) => void;
  onClipClick?: (clip: MediaClip, track: string, e: React.MouseEvent) => void;
  /** Clique no vazio de uma faixa (não vem logo depois de uma seleção por área). */
  onEmptyClick?: (e: React.MouseEvent) => void;
  /** Ao soltar a seleção por área: os ids pegos e se Shift/Ctrl somava. */
  onAreaSelect?: (ids: Set<string>, info: { additive: boolean }) => void;
  /** O que a área marca enquanto arrasta, dado o que ela pega (ex.: o bloco inteiro). */
  expandArea?: (ids: Set<string>) => Set<string>;
  /** Navalha: corte no tempo `t` (já no quadro e no ímã). */
  onCut?: (clip: MediaClip, track: string, t: number) => void;
  onScrubStart?: () => void;
  onScrub?: (t: number) => void;
  onScrubEnd?: (t: number) => void;
  onScroll?: (p: { left: number; top: number }) => void;
  /** Frase nas faixas vazias. */
  emptyHints?: { track: string; text: string }[];
  /** Atalhos próprios: = e − (zoom), Shift+Z (caber), V e C (ferramenta). Desligue se a tela já
   *  tem um teclado. */
  keyboard?: boolean;
  /** A tela está à vista? (app com abas vivas por trás: o teclado é só da aba à vista). Sem ele, sempre. */
  isActive?: () => boolean;
  onToolChange?: (tool: "select" | "razor") => void;
  /** Região de ciclo (s), desenhada no topo da régua; `active` acende o trecho. */
  loop?: { start: number; end: number; active: boolean } | null;
  /** Arrastar no topo da régua (ou Shift+arrastar nela) marca o trecho; arrastar a faixa move e as
   *  pontas esticam. Sai uma vez, ao soltar. Sem ele, não há faixa de ciclo. */
  onLoopChange?: (r: { start: number; end: number }) => void;
  /** Clique (sem arrastar) na faixa do ciclo: liga e desliga. */
  onLoopToggle?: () => void;
  /** Onde o tempo do ciclo gruda (ex.: no tempo da música). Alt solta. */
  snapTime?: (t: number) => number;
  /** Envolve os cabeçalhos e a área (menu de contexto, por exemplo). */
  wrapHeaders?: (node: React.ReactElement) => React.ReactNode;
  wrapArea?: (node: React.ReactElement) => React.ReactNode;
  className?: string;
  headersClassName?: string;
  areaClassName?: string;
}

const STATE_OFF: TrackState = { locked: false, muted: false, solo: false };
const nada = () => {};

export function MediaTimeline(props: MediaTimelineProps) {
  const {
    controller: tl, tracks, clock, selected, renderClip, trackHeight = 34, tool = "select", snap = true, snapPoints = [], snapPx = 8,
    formatTime: fmt, trackState = () => STATE_OFF, selectedTracks, editingTrack = null, headerLabels,
    onMove, onResize, onClipClick, onEmptyClick, onAreaSelect, expandArea, onCut, onScrubStart, onScrub, onScrubEnd, onScroll,
    emptyHints, keyboard = true, isActive, onToolChange, wrapHeaders, wrapArea, className, headersClassName, areaClassName,
    loop = null, onLoopChange, onLoopToggle, snapTime,
  } = props;
  const { startLeft, fps, pxPerSecond, ruler, width, duration } = tl;
  const formatTime = React.useMemo(() => fmt ?? ((t: number) => timecode(t, fps)), [fmt, fps]);
  const overlay = React.useRef<OverlayHandle>(null);
  const headers = React.useRef<HTMLDivElement>(null);
  const marqueeAt = React.useRef(0);
  // O que a seleção por área marca agora: o clipe que entra na janela no meio do gesto já nasce marcado.
  const inMarquee = React.useRef<Set<string>>(new Set());
  const areaActive = React.useRef(false);

  // ── Faixas e clipes → linhas da lib, com cache por array de clipes ──────────
  // A lib copia os dados para um estado e redesenha tudo quando o array muda; com o cache, um
  // render de quem usa que não mexeu em clipe nenhum não chega à lib.
  const cache = React.useRef(new WeakMap<MediaClip[], { row: TimelineRow; h: number; locked: boolean }>());
  const prevRows = React.useRef<TimelineRow[]>([]);
  const rows = React.useMemo(() => {
    const out = tracks.map((t) => {
      const h = t.height ?? trackHeight, locked = !!t.locked;
      const c = cache.current.get(t.clips);
      if (c && c.row.id === t.id && c.h === h && c.locked === locked) return c.row;
      const row: TimelineRow = {
        id: t.id, rowHeight: h,
        actions: t.clips.map((k) => ({
          id: k.id, start: k.start, end: k.end, effectId: k.kind ?? "clip",
          movable: !locked && k.movable !== false, flexible: !locked && k.resizable !== false,
          ...(k.min !== undefined ? { minStart: k.min } : {}), ...(k.max !== undefined ? { maxEnd: k.max } : {}),
        })),
      };
      cache.current.set(t.clips, { row, h, locked });
      return row;
    });
    const same = out.length === prevRows.current.length && out.every((r, i) => r === prevRows.current[i]);
    return same ? prevRows.current : (prevRows.current = out);
  }, [tracks, trackHeight]);
  // Pelas linhas, não pelas faixas: quem usa costuma montar as faixas a cada render, e um índice
  // novo redesenharia todos os clipes. As linhas só mudam quando um array de clipes, a altura ou
  // a trava mudam (o que o índice guarda da faixa: id e trava).
  const clipIndex = React.useMemo(() => {
    const m = new Map<string, { clip: MediaClip; track: MediaTrack }>();
    for (const t of tracks) for (const c of t.clips) m.set(c.id, { clip: c, track: t });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  // ── Seleção: atributo no DOM, não dado da lib ───────────────────────────────
  const selectedIds = React.useMemo(() => {
    const s = new Set(selected ?? []);
    for (const t of tracks) for (const c of t.clips) if (c.selected) s.add(c.id);
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, rows]);
  // O clipe desenhado depois (janela nova, rolagem) já nasce marcado pelo `getActionRender`.
  const selectedNow = React.useRef(selectedIds);
  selectedNow.current = selectedIds;
  React.useLayoutEffect(() => {
    tl.box.current?.querySelectorAll<HTMLElement>("[data-mt-clip]").forEach((el) => {
      const on = selectedIds.has(el.dataset.mtClip!);
      if (el.hasAttribute("data-selected") !== on) el.toggleAttribute("data-selected", on);
    });
  }, [selectedIds, tl.box]);
  const kinds = [...new Set(tracks.flatMap((t) => t.clips.map((c) => c.kind ?? "clip")))].sort().join(",");
  const effects = React.useMemo(() => Object.fromEntries(kinds.split(",").map((k) => [k, { id: k }])), [kinds]);
  const geometry = React.useMemo(() => {
    let top = 0;
    return tracks.map((t) => { const h = t.height ?? trackHeight; const g = { id: t.id, top, h }; top += h; return g; });
  }, [tracks, trackHeight]);

  // ── Geometria e ímã ─────────────────────────────────────────────────────────
  const trackAtY = (y: number) => {
    const yy = y - TRACKS_TOP + tl.scrollTop.current;
    return geometry.find((g) => yy >= g.top && yy < g.top + g.h) ?? null;
  };
  const local = (e: { clientX: number; clientY: number }) => {
    const r = tl.box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const snapped = (t: number, free: boolean, extra: number[] = []) => {
    if (!snap || free) return { t, snapped: false };
    const p = snapTo(t, extra.length ? [...snapPoints, ...extra] : snapPoints, snapPx / pxPerSecond);
    return p === null ? { t, snapped: false } : { t: p, snapped: true };
  };
  const onFrame = (t: number) => Math.round(t * fps) / fps;
  // A faixa sob o mouse acende também o cabeçalho dela.
  const markHeader = (id: string | null) => {
    headers.current?.querySelectorAll<HTMLElement>("[data-track]").forEach((el) => el.toggleAttribute("data-hover", el.dataset.track === id));
  };
  const clearHover = () => { overlay.current?.set({ ghost: null, hoverTrack: null, razor: null, tip: null }); markHeader(null); };

  // ── Arrasto de clipe entre faixas ──────────────────────────────────────────
  // A lib só arrasta na horizontal e não passa o evento: o ponteiro e o Alt vêm da janela, e a
  // faixa de destino sai da altura do ponteiro ao soltar (abaixo da última = faixa nova).
  const ptr = React.useRef({ x: 0, y: 0, alt: false });
  const arrasto = React.useRef<(() => void) | null>(null);
  const elDoClipe = (id: string) => tl.box.current?.querySelector<HTMLElement>(`[data-mt-clip="${CSS.escape(id)}"]`) ?? null;
  React.useEffect(() => {
    const mv = (e: PointerEvent) => { ptr.current = { x: e.clientX, y: e.clientY, alt: e.altKey }; };
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Alt") return;
      ptr.current.alt = e.type === "keydown";
      // Alt apertado ou solto no meio do arrasto: o feedback muda sem mexer o mouse
      if (arrasto.current) { e.preventDefault(); arrasto.current(); }
    };
    window.addEventListener("pointermove", mv, true);
    window.addEventListener("pointerdown", mv, true);
    window.addEventListener("keydown", k);
    window.addEventListener("keyup", k);
    // Alt+Tab perde o keyup: sem isso o próximo arrasto copiaria
    const solta = () => { ptr.current.alt = false; };
    window.addEventListener("blur", solta);
    return () => {
      window.removeEventListener("blur", solta);
      window.removeEventListener("pointermove", mv, true);
      window.removeEventListener("pointerdown", mv, true);
      window.removeEventListener("keydown", k);
      window.removeEventListener("keyup", k);
    };
  }, []);
  const dropAt = (from: string): { track: string | null; copy: boolean } => {
    const copy = ptr.current.alt;
    if (!tl.box.current) return { track: from, copy };
    const y = local({ clientX: ptr.current.x, clientY: ptr.current.y }).y;
    const last = geometry[geometry.length - 1];
    if (last && y - TRACKS_TOP + tl.scrollTop.current >= last.top + last.h) return { track: null, copy };
    const g = trackAtY(y);
    const alvo = g ? tracks.find((t) => t.id === g.id) : null;
    // faixa travada, ou sem clipes próprios (cabeçalho de grupo), não recebe
    return { track: alvo && !alvo.locked && !alvo.group ? alvo.id : from, copy };
  };

  // ── Agulha: arrastar na régua é scrub contínuo; Alt solta do ímã ─────────────
  const dragPlayhead = (e: React.PointerEvent) => {
    // Sem preventDefault: o clique na régua precisa tirar o foco de um campo, senão o Ctrl+Z
    // seguinte vai para o campo e não para a timeline.
    const focus = document.activeElement as HTMLElement | null;
    if (focus?.closest("input, textarea, [contenteditable=\"true\"]")) focus.blur();
    onScrubStart?.();
    let last = clock.get();
    overlay.current?.set({ ghost: null });
    // A tela acompanha o arrasto: perto da borda (ou além dela), a timeline rola sozinha, mais rápido
    // quanto mais perto do fim, e a agulha continua presa ao ponteiro enquanto a vista anda.
    let px = 0, alt = false, rolando = 0;
    const aplicar = () => {
      const g = snapped(tl.timeAtX(Math.max(0, Math.min(larguraDaArea(), px))), alt);
      // Só o relógio anda: quem usa re-renderiza uma vez, ao soltar.
      last = Math.max(0, Math.min(duration, g.t));
      clock.set(last);
      overlay.current?.set({ scrub: { snapped: g.snapped } });
      onScrub?.(last);
    };
    const BORDA = 64, MAX = 28;
    // A largura é a da área da timeline (onde o ponteiro é medido), não a da caixa com os nomes das
    // trilhas: com a da caixa, a "borda" ficava além do fim da área e nunca era alcançada.
    const larguraDaArea = () => (tl.timeline.current as unknown as { target?: HTMLElement } | null)?.target?.clientWidth || tl.width;
    const rolar = () => {
      const w = larguraDaArea();
      const f = px < BORDA ? -Math.min(1, (BORDA - px) / BORDA) : px > w - BORDA ? Math.min(1, (px - (w - BORDA)) / BORDA) : 0;
      if (f !== 0) {
        const antes = tl.scrollLeft.current;
        tl.setScroll(antes + Math.sign(f) * MAX * f * f);
        aplicar();
      }
      rolando = requestAnimationFrame(rolar);
    };
    const move = (ev: PointerEvent | React.PointerEvent) => {
      px = local(ev).x; alt = ev.altKey;
      aplicar();
    };
    const up = () => {
      cancelAnimationFrame(rolando);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      overlay.current?.set({ scrub: null });
      onScrubEnd?.(last);
    };
    move(e);
    rolando = requestAnimationFrame(rolar);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // ── Ciclo: a faixa no topo da régua. Durante o gesto só a camada redesenha; quem usa recebe ao soltar.
  const dragLoop = (e: React.PointerEvent, part: "new" | "body" | "start" | "end") => {
    e.preventDefault();
    e.stopPropagation();
    const r0 = loop ?? { start: 0, end: 0 };
    const t0 = tl.timeAtX(local(e).x);
    const MIN = 0.1;
    let moved = false;
    let draft = { start: r0.start, end: r0.end };
    const move = (ev: PointerEvent) => {
      const t = tl.timeAtX(local(ev).x);
      if (!moved && Math.abs(t - t0) * pxPerSecond < 3) return;
      moved = true;
      const q = (x: number) => (snapTime && !ev.altKey ? snapTime(x) : x);
      if (part === "new") { const a = q(t0), b = q(t); draft = { start: Math.min(a, b), end: Math.max(a, b) }; }
      else if (part === "body") { const s = Math.max(0, q(r0.start + t - t0)); draft = { start: s, end: s + r0.end - r0.start }; }
      else if (part === "start") draft = { start: Math.max(0, Math.min(q(t), r0.end - MIN)), end: r0.end };
      else draft = { start: r0.start, end: Math.max(q(t), r0.start + MIN) };
      overlay.current?.set({ loopDraft: { ...draft } });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      overlay.current?.set({ loopDraft: null });
      if (!moved) { if (part !== "new") onLoopToggle?.(); return; }
      if (draft.end - draft.start >= MIN) onLoopChange?.(draft);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // ── Seleção por área: pega, ao vivo, os clipes que o retângulo toca ───────────
  const selectByArea = (e: React.PointerEvent) => {
    // O começo fica no conteúdo (com a rolagem), para o retângulo crescer com a rolagem automática.
    const p0 = local(e);
    const ini = { x: p0.x + tl.scrollLeft.current, y: p0.y + tl.scrollTop.current };
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    let moved = false, last = p0, frame = 0, dirty = false;
    let marked = new Set<string>();
    let picked: Set<string> | null = null;
    const box = tl.box.current!;
    // Os clipes desenhados, indexados uma vez (uma busca no DOM por clipe custava ~8 ms ao soltar
    // com 300 clipes). A rolagem real pode trocar a janela desenhada: aí o índice é refeito.
    let drawn: Map<string, Element> | null = null;
    const mark = (id: string, on: boolean) => {
      if (!drawn) { drawn = new Map(); box.querySelectorAll<HTMLElement>("[data-mt-clip]").forEach((el) => drawn!.set(el.dataset.mtClip!, el)); }
      drawn.get(id)?.toggleAttribute("data-in-marquee", on);
    };
    // O retângulo é um elemento só do DOM, criado no gesto: sem estado do React a cada movimento.
    let rect: HTMLDivElement | null = null;
    // Rolagem automática do gesto: o quanto a vista andou além da rolagem real (px). Rolar a grade
    // da lib re-renderiza todas as ações a cada passo (o cache de células dela não vale, porque a
    // lib clona cada linha); então o conteúdo anda por `translate` e a rolagem real só entra quando
    // o desvio passa do limite (a janela desenhada tem folga para isso) ou ao soltar.
    const grid = box.querySelector<HTMLElement>(".timeline-editor-edit-area .ReactVirtualized__Grid");
    const maxX = grid ? grid.scrollWidth - grid.clientWidth : 0, maxY = grid ? grid.scrollHeight - grid.clientHeight : 0;
    const off = { x: 0, y: 0 };
    const sl = () => tl.scrollLeft.current + off.x, st = () => tl.scrollTop.current + off.y;
    const shift = () => {
      const on = off.x !== 0 || off.y !== 0;
      const set = (el: Element | null | undefined, v: string) => { if (el) (el as HTMLElement).style.translate = on ? v : ""; };
      set(grid?.firstElementChild, `${-off.x}px ${-off.y}px`);
      set(box.querySelector(".timeline-editor-time-area .ReactVirtualized__Grid__innerScrollContainer"), `${-off.x}px 0`);
      const over = box.querySelector(".mt-overlay");
      set(over, `${-off.x}px 0`);
      over?.querySelectorAll(".mt-empty-hint").forEach((h) => set(h, `${off.x}px ${-off.y}px`));
      if (headers.current) headers.current.scrollTop = st();
    };
    const flush = () => {
      if (!grid || (off.x === 0 && off.y === 0)) return;
      const l = sl(), t = st();
      off.x = 0; off.y = 0;
      shift();
      // As refs já valem a rolagem nova (o evento de rolagem chega depois e confirma).
      tl.scrollLeft.current = l; tl.scrollTop.current = t;
      grid.scrollLeft = l; grid.scrollTop = t;
      drawn = null;
    };
    const update = () => {
      const p = last;
      const ax = ini.x - sl(), ay = ini.y - st();
      const x = Math.max(0, Math.min(ax, p.x)), y = Math.max(TRACKS_TOP, Math.min(ay, p.y));
      const r = { x, y, w: Math.max(0, Math.min(width, Math.max(ax, p.x)) - x), h: Math.max(0, Math.max(ay, p.y) - y) };
      if (!rect) { rect = document.createElement("div"); rect.className = "mt-marquee"; rect.setAttribute("aria-hidden", ""); box.appendChild(rect); }
      rect.style.transform = `translate(${r.x}px, ${r.y}px)`;
      rect.style.width = `${r.w}px`; rect.style.height = `${r.h}px`;
      // Acertos pela geometria (faixas e tempos), sem ler o layout de cada clipe.
      const ids = new Set<string>();
      const cx0 = r.x + sl(), cx1 = cx0 + r.w;
      const cy0 = r.y - TRACKS_TOP + st(), cy1 = cy0 + r.h;
      tracks.forEach((t, i) => {
        const g = geometry[i];
        if (g.top >= cy1 || g.top + g.h <= cy0 || t.locked) return;
        for (const c of t.clips) {
          if (c.selectable === false) continue;
          const x0 = startLeft + c.start * pxPerSecond, x1 = Math.max(x0 + 6, startLeft + c.end * pxPerSecond);
          if (x1 >= cx0 && x0 <= cx1) ids.add(c.id);
        }
      });
      // Durante o gesto, a seleção é só visual (atributo no DOM, trocando só o que mudou); quem usa
      // recebe uma vez, ao soltar. Antes, cada quadro re-renderizava todas as ações.
      const now = expandArea ? expandArea(ids) : ids;
      for (const k of marked) if (!now.has(k)) mark(k, false);
      for (const k of now) if (!marked.has(k)) mark(k, true);
      marked = now;
      inMarquee.current = now;
      picked = ids;
    };
    // Rolagem automática perto da borda (pelo desvio `off`, ver acima).
    const roll = () => {
      const p = last, edge = 28, high = box.clientHeight;
      const dx = p.x < edge ? p.x - edge : p.x > width - edge ? p.x - (width - edge) : 0;
      const dy = p.y < TRACKS_TOP + edge && p.y < ini.y - st() ? p.y - TRACKS_TOP - edge : p.y > high - edge ? p.y - (high - edge) : 0;
      const step = (d: number) => Math.sign(d) * Math.max(1, Math.abs(d * 0.4));
      const clamp = (v: number, real: number, max: number) => Math.max(-real, Math.min(max - real, v));
      const nx = dx ? clamp(off.x + step(dx), tl.scrollLeft.current, maxX) : off.x;
      const ny = dy ? clamp(off.y + step(dy), tl.scrollTop.current, maxY) : off.y;
      const rolled = nx !== off.x || ny !== off.y;
      if (rolled) {
        off.x = nx; off.y = ny;
        // Na horizontal a régua da lib só desenha as marcas à vista: o desvio fica curto.
        if (Math.abs(off.x) > 64 || Math.abs(off.y) > (high - TRACKS_TOP) / 2) flush(); else shift();
      }
      // No máximo uma conta por quadro, mesmo com o mouse mandando vários movimentos.
      if (rolled || dirty) { dirty = false; update(); }
      frame = requestAnimationFrame(roll);
    };
    const move = (ev: PointerEvent) => {
      last = local(ev);
      if (!moved && Math.hypot(last.x - p0.x, last.y - p0.y) < 4) return;
      if (!moved) { clearHover(); frame = requestAnimationFrame(roll); }
      moved = true;
      areaActive.current = true;
      dirty = true;
    };
    const up = () => {
      cancelAnimationFrame(frame);
      if (dirty) update();
      flush();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      rect?.remove();
      areaActive.current = false;
      inMarquee.current = new Set();
      for (const k of marked) mark(k, false);
      if (moved) marqueeAt.current = performance.now();
      if (moved && picked) onAreaSelect?.(picked, { additive });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // ── Ponteiro na área: régua, vazio, navalha e hover ──────────────────────────
  const clipUnder = (el: HTMLElement) => {
    const id = el.closest<HTMLElement>("[data-mt-clip]")?.dataset.mtClip;
    return id ? clipIndex.get(id) ?? null : null;
  };
  const pointer = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const el = e.target as HTMLElement;
      const naFaixa = el.closest<HTMLElement>("[data-mt-loop]");
      if (naFaixa && onLoopChange) { dragLoop(e, (naFaixa.dataset.mtLoop as "new" | "body" | "start" | "end") || "body"); return; }
      if (el.closest(".timeline-editor-time-area")) {
        if (e.shiftKey && onLoopChange) dragLoop(e, "new"); else dragPlayhead(e);
        return;
      }
      const hit = clipUnder(el);
      if (tool === "razor") {
        if (hit && !hit.track.locked && hit.clip.selectable !== false) onCut?.(hit.clip, hit.track.id, snapped(onFrame(tl.timeAtX(local(e).x)), e.altKey, [clock.get()]).t);
        return;
      }
      if (el.closest(".timeline-editor-edit-area") && !el.closest(".timeline-editor-action")) selectByArea(e);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const now = overlay.current?.get();
      if (e.buttons && (now?.scrub || areaActive.current || now?.hud)) return;
      const p = local(e);
      const onRuler = p.y < RULER_HEIGHT;
      const t = onRuler ? null : trackAtY(p.y);
      const hit = onRuler ? null : clipUnder(e.target as HTMLElement);
      // Clipe estreito (o nome não cabe): dica com nome, início e duração em cima dele.
      let tip = null;
      const action = hit?.clip.name ? (e.target as HTMLElement).closest<HTMLElement>(".timeline-editor-action") : null;
      if (hit && action && !e.buttons && action.offsetWidth < 64) {
        const r = action.getBoundingClientRect(), b = tl.box.current!.getBoundingClientRect();
        tip = { x: r.left - b.left + r.width / 2, y: r.top - b.top, name: hit.clip.name!, start: hit.clip.start, duration: hit.clip.end - hit.clip.start };
      }
      overlay.current?.set({
        ghost: onRuler ? tl.timeAtX(p.x) : null,
        hoverTrack: t?.id ?? null,
        razor: tool === "razor" && t && hit && hit.clip.selectable !== false ? { t: snapped(onFrame(tl.timeAtX(p.x)), e.altKey, [clock.get()]).t, track: t.id } : null,
        tip,
      });
      markHeader(t?.id ?? null);
    },
    onPointerLeave: clearHover,
  };

  // HUD do arrasto e do aparo: início, duração e o quanto andou desde que pegou.
  const showHud = (action: TimelineAction, track: string, start: number, end: number, edge?: "left" | "right") => {
    const o = clipIndex.get(action.id)?.clip;
    if (!o) return;
    const delta = edge === "right" ? (end - start) - (o.end - o.start) : start - o.start;
    // ímã: a borda que caiu numa borda de outro clipe, na agulha ou num ponto de ímã
    let snapAt: number | null = null;
    if (snap) {
      const tol = 0.75 / pxPerSecond;
      const bordas = edge === "left" ? [start] : edge === "right" ? [end] : [start, end];
      const alvos = [clock.get(), ...snapPoints];
      for (const t of tracks) for (const c of t.clips) if (c.id !== action.id) alvos.push(c.start, c.end);
      snapAt = bordas.find((b) => alvos.some((a) => Math.abs(a - b) < tol)) ?? null;
    }
    overlay.current?.set({ hud: { track, start, duration: end - start, delta, snapAt }, ghost: null, razor: null });
  };

  // ── Teclado próprio (opcional) ──────────────────────────────────────────────
  React.useEffect(() => {
    if (!keyboard) return;
    const key = (e: KeyboardEvent) => {
      if (isActive && !isActive()) return;
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable=\"true\"], [role=dialog]") || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (e.key === "=" || e.key === "+") tl.zoomTo(tl.zoomTarget() * 1.5);
      else if (e.key === "-" || e.key === "_") tl.zoomTo(tl.zoomTarget() / 1.5);
      else if (k === "z" && e.shiftKey) tl.fit();
      else if (k === "v") onToolChange?.("select");
      else if (k === "c") onToolChange?.("razor");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  // Os eventos da lib passam por uma ref: o elemento da lib fica memorizado (abaixo) e não pode
  // segurar funções de um render velho.
  const live = {
    clickAction: (e: React.MouseEvent<HTMLElement, MouseEvent>, action: TimelineAction, row: TimelineRow) => { const hit = clipIndex.get(action.id); if (hit) onClipClick?.(hit.clip, row.id, e); },
    clickRow: (e: React.MouseEvent<HTMLElement, MouseEvent>) => {
      // Clique no vazio da faixa (menos logo depois de uma seleção por área).
      if (performance.now() - marqueeAt.current < 300) return;
      if (!(e.target as HTMLElement).closest(".mt-clip")) onEmptyClick?.(e);
    },
    moving: (action: TimelineAction, row: TimelineRow, start: number, end: number) => {
      arrasto.current = () => liveRef.current.moving(action, row, start, end);
      showHud(action, row.id, start, end);
      const d = dropAt(row.id);
      const o = clipIndex.get(action.id)?.clip;
      const fora = d.track !== row.id;
      // o clipe que a lib arrasta fica na faixa de origem: apagado quando vai pra outra, e um
      // fantasma mostra onde ele cai; na cópia, outro fantasma mostra o original que fica
      elDoClipe(action.id)?.toggleAttribute("data-arrastando-fora", fora);
      document.body.dataset.mtArrasto = d.copy ? "copia" : "move";
      overlay.current?.set({ drop: fora || d.copy ? { ...d, from: row.id, start, end, o0: o?.start ?? start, o1: o?.end ?? end } : null });
    },
    resizing: (action: TimelineAction, row: TimelineRow, start: number, end: number, dir: "left" | "right") => {
      // Passou da borda do material: a lib segura a borda no último passo válido (`false`).
      const o = clipIndex.get(action.id)?.clip;
      const b = o?.trim;
      if (b && ((dir === "left" && b.min !== undefined && start < b.min - 1e-6) || (dir === "right" && b.max !== undefined && end > b.max + 1e-6))) return false;
      showHud(action, row.id, start, end, dir);
      // conteúdo de largura fixa: pela esquerda ele volta o que a borda andou, e só recorta
      if (o) elDoClipe(action.id)?.style.setProperty("--mt-trim", `${dir === "left" ? (start - o.start) * pxPerSecond : 0}px`);
      return true;
    },
    moveEnd: (action: TimelineAction, row: TimelineRow, start: number, end: number) => {
      const d = dropAt(row.id);
      arrasto.current = null;
      elDoClipe(action.id)?.removeAttribute("data-arrastando-fora");
      delete document.body.dataset.mtArrasto;
      overlay.current?.set({ hud: null, drop: null });
      const hit = clipIndex.get(action.id);
      if (hit) onMove?.({ clip: hit.clip, track: d.track ?? row.id, start, end, newTrack: d.track === null, copy: d.copy });
    },
    resizeEnd: (action: TimelineAction, row: TimelineRow, start: number, end: number, dir: "left" | "right") => {
      overlay.current?.set({ hud: null });
      // o dado novo chega no próximo render; tira o desvio depois dele pra não piscar
      requestAnimationFrame(() => elDoClipe(action.id)?.style.removeProperty("--mt-trim"));
      const hit = clipIndex.get(action.id);
      if (hit) onResize?.({ clip: hit.clip, track: row.id, start, end, edge: dir });
    },
    scroll: (scrollTop: number, scrollLeft: number) => {
      tl.scrollLeft.current = scrollLeft; tl.scrollTop.current = scrollTop;
      overlay.current?.set({ left: scrollLeft, top: scrollTop });
      if (headers.current) headers.current.scrollTop = scrollTop;
      onScroll?.({ left: scrollLeft, top: scrollTop });
    },
  };
  const liveRef = React.useRef(live);
  liveRef.current = live;
  // A lib re-renderiza todas as ações a cada render de quem a contém (não é memorizada): o
  // elemento dela só muda quando muda o que ela desenha. Um render de quem usa que só trocou a
  // seleção, o painel ou o HUD não chega às 300 ações.
  const lib = React.useMemo(() => (
      <VisibleTimeline ref={tl.timeline} anchor={tl.anchor.current} style={{ width: "100%", height: "100%" }} editorData={rows} effects={effects}
        // Régua que se adapta ao zoom: segundos longe, meio segundo, quadros de perto.
        scale={ruler.step} scaleWidth={pxPerSecond * ruler.step} scaleSplitCount={ruler.divisions} startLeft={startLeft} rowHeight={trackHeight}
        minScaleCount={ruler.count} maxScaleCount={ruler.count} autoScroll gridSnap={snap} dragLine={snap}
        // A agulha é a da camada por cima (arrasta pela régua, gruda, tem HUD).
        hideCursor disableDrag={tool === "razor"}
        getScaleRender={(s) => <span className="mt-num">{rulerLabel(s, fps)}</span>}
        getActionRender={(a, row) => {
          const hit = clipIndex.get(a.id);
          if (!hit) return null;
          return (
            <span className="mt-clip" data-mt-clip={a.id} data-selected={selectedNow.current.has(a.id) ? "" : undefined}
              data-in-marquee={inMarquee.current.has(a.id) ? "" : undefined} data-muted={hit.track.muted ? "" : undefined}>
              {renderClip(hit.clip, row.id, { px: (a.end - a.start) * pxPerSecond, pps: pxPerSecond })}
            </span>
          );
        }}
        onClickActionOnly={(e, { action, row }) => liveRef.current.clickAction(e, action, row)}
        onClickRow={(e) => liveRef.current.clickRow(e)}
        onActionMoving={({ action, row, start, end }) => { liveRef.current.moving(action, row, start, end); }}
        onActionResizing={({ action, row, start, end, dir }) => liveRef.current.resizing(action, row, start, end, dir)}
        onActionMoveEnd={({ action, row, start, end }) => liveRef.current.moveEnd(action, row, start, end)}
        onActionResizeEnd={({ action, row, start, end, dir }) => liveRef.current.resizeEnd(action, row, start, end, dir)}
        onScroll={({ scrollTop, scrollLeft }) => liveRef.current.scroll(scrollTop, scrollLeft)} />
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [rows, effects, ruler.step, ruler.divisions, ruler.count, pxPerSecond, startLeft, trackHeight, snap, tool, fps, clipIndex, renderClip]);
  // (A âncora do zoom só vale no render da escala nova, e `pxPerSecond` já está nas dependências.)

  const head = (
    <TrackHeaders ref={headers} top={TRACKS_TOP} className={headersClassName} labels={headerLabels}
      tracks={tracks.map((t) => ({ ...t, height: t.height ?? trackHeight }))} state={trackState}
      selected={selectedTracks ?? new Set()} editing={editingTrack}
      onEdit={props.onTrackEdit ?? nada} onRename={props.onTrackRename ?? nada} onSelect={props.onTrackSelect ?? nada}
      onLock={props.onTrackLock ?? nada} onMute={props.onTrackMute ?? nada} onSolo={props.onTrackSolo ?? nada}
      onCollapse={props.onTrackCollapse ?? nada} onHide={props.onTrackHide} onDelete={props.onTrackDelete} menuExtra={props.trackMenuExtra} />
  );
  const area = (
    <div ref={tl.ligarBox} className={cn("mt-viewport", tool === "razor" && "is-razor", areaClassName)} {...pointer}>
      {lib}
      <Overlay ref={overlay} startLeft={startLeft} pxPerSecond={pxPerSecond} clock={clock} duration={duration} width={width} geometry={geometry}
        step={ruler.step} fps={fps} formatTime={formatTime} hints={emptyHints} loop={loop} loopLane={!!onLoopChange} />
    </div>
  );
  return (
    <div className={cn("mt", className)}>
      {wrapHeaders ? wrapHeaders(head) : head}
      {wrapArea ? wrapArea(area) : area}
    </div>
  );
}
