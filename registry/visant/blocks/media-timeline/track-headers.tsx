import * as React from "react";
import * as Menu from "@radix-ui/react-context-menu";
import { ChevronRight, EyeOff, Lock, LockOpen, Pencil, SlidersHorizontal, Trash2, Volume2, VolumeX } from "lucide-react";
import { InlineEdit } from "@/components/ui/inline-edit";
import { cn } from "@/lib/utils";

// Cabeçalhos das faixas: nome (renomeável no lugar), cor, solo, calar, esconder e travar, e os
// grupos que recolhem. Não sabe de dado: recebe as faixas e o estado por props e devolve cada
// gesto por callback.

export interface TrackHeader {
  id: string;
  label: string;
  height: number;
  /** Cor do ponto (valor CSS, de preferência um token). Sem cor, sem ponto. */
  color?: string;
  /** Cabeçalho de grupo: recolhido ou não, e quantas faixas tem. */
  group?: { collapsed: boolean; count: number };
  /** Faixa dentro de um grupo aberto: recua um passo. */
  nested?: boolean;
  /** Quais botões a linha tem. */
  controls?: { solo?: boolean; mute?: boolean; hide?: boolean; lock?: boolean };
  renamable?: boolean;
  /** Linha de baixo, discreta (ex.: o sample da faixa). */
  detail?: string;
}
export interface TrackState { locked: boolean; muted: boolean; solo: boolean; hidden?: boolean }

export interface TrackHeaderLabels {
  list: string; name: string; solo: string; mute: string; unmute: string; hide: string;
  lock: string; unlock: string; expand: string; collapse: string; renameHint: string;
  rename: string; open: string; remove: string; show: string;
}
export const TRACK_HEADER_LABELS: TrackHeaderLabels = {
  list: "Faixas", name: "Nome da faixa", solo: "Solo em", mute: "Calar", unmute: "Ouvir", hide: "Esconder",
  lock: "Travar", unlock: "Destravar", expand: "Abrir", collapse: "Recolher", renameHint: "dois cliques ou F2 renomeiam",
  rename: "Renomear", open: "Editar no painel", remove: "Apagar", show: "Mostrar",
};

export interface TrackHeadersProps {
  tracks: TrackHeader[];
  state: (id: string) => TrackState;
  selected: Set<string>;
  editing: string | null;
  /** Espaço em cima (a altura da régua), para as linhas casarem com as faixas. */
  top: number;
  className?: string;
  labels?: Partial<TrackHeaderLabels>;
  onEdit: (id: string | null) => void;
  onRename: (id: string, name: string) => void;
  onSelect: (id: string, additive: boolean) => void;
  onLock: (id: string) => void;
  onMute: (id: string) => void;
  onSolo: (id: string) => void;
  onCollapse: (id: string) => void;
  /** Tira a linha da timeline (quem chama decide onde ela continua aparecendo). */
  onHide?: (id: string) => void;
  /** Botão direito no nome: com isto o menu ganha "Apagar". */
  onDelete?: (id: string) => void;
  /** Itens a mais no menu da linha (cor, grupo...), antes do "Apagar". Use `TrackMenuItem`. */
  menuExtra?: (id: string) => React.ReactNode;
}

export const TrackHeaders = React.forwardRef<HTMLDivElement, TrackHeadersProps>(function TrackHeaders(
  { tracks, state, selected, editing, top, className, labels, onEdit, onRename, onSelect, onLock, onMute, onSolo, onCollapse, onHide, onDelete, menuExtra }, ref) {
  const L = { ...TRACK_HEADER_LABELS, ...labels };
  // Renomear pelo menu espera o menu fechar e soltar o foco; antes disso o campo nasce sem foco e a
  // digitação cai nos atalhos do editor.
  const depois = React.useRef<(() => void) | null>(null);
  return (
    <div ref={ref} role="listbox" aria-label={L.list} aria-multiselectable className={cn("mt-headers", className)} style={{ paddingTop: top }}>
      {tracks.map((t) => {
        const s = state(t.id);
        const c = t.controls ?? {};
        return (
          <Menu.Root key={t.id}>
          <Menu.Trigger asChild>
          <div role="option" aria-selected={selected.has(t.id)} tabIndex={0} data-track={t.id} data-alvo={`faixa:${t.id}`}
            className={cn("mt-track-header", t.group && "is-group", t.nested && "is-nested", s.muted && "is-muted")}
            style={{ height: t.height }}
            onClick={(e) => { if (!(e.target as HTMLElement).closest("button, input")) onSelect(t.id, e.shiftKey || e.ctrlKey || e.metaKey); }}
            onDoubleClick={(e) => { if (t.renamable && !(e.target as HTMLElement).closest("button")) onEdit(t.id); }}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === "F2" && t.renamable) { e.preventDefault(); e.stopPropagation(); onEdit(t.id); }
              else if (e.key === "Delete" && onDelete && !t.group) { e.preventDefault(); e.stopPropagation(); onDelete(t.id); }
              else if ((e.key === "Enter" || e.key === " ") && t.group) { e.preventDefault(); e.stopPropagation(); onCollapse(t.id); }
            }}>
            {t.group ? (
              <button type="button" className="mt-track-chevron" aria-expanded={!t.group.collapsed} aria-label={`${t.group.collapsed ? L.expand : L.collapse} ${t.label}`} onClick={() => onCollapse(t.id)}>
                <ChevronRight className={cn(!t.group.collapsed && "rotate-90")} />
              </button>
            ) : null}
            {t.group && t.color ? <span aria-hidden className="mt-track-dot" style={{ background: t.color }} /> : !t.group && t.color ? <span aria-hidden className="mt-track-dot" style={{ background: t.color }} /> : null}
            {editing === t.id
              ? <TrackRename value={t.label} label={L.name} onSave={(n) => { onRename(t.id, n); onEdit(null); }} onCancel={() => onEdit(null)} />
              : <span className="mt-track-text"><span className="mt-track-name" title={t.renamable ? `${t.label} (${L.renameHint})` : t.label}>{t.label}{t.group ? <span className="mt-num mt-track-count"> {t.group.count}</span> : null}</span>{t.detail ? <span className="mt-track-detail" title={t.detail}>{t.detail}</span> : null}</span>}
            <span className="mt-track-actions">
              {c.solo ? <TrackButton active={s.solo} label={`${L.solo} ${t.label}`} onClick={() => onSolo(t.id)}><span className="mt-track-solo">S</span></TrackButton> : null}
              {c.mute ? <TrackButton active={s.muted} label={`${s.muted ? L.unmute : L.mute} ${t.label}`} onClick={() => onMute(t.id)}>{s.muted ? <VolumeX /> : <Volume2 />}</TrackButton> : null}
              {c.hide && onHide ? <TrackButton active={false} label={`${L.hide} ${t.label}`} onClick={() => onHide(t.id)}><EyeOff /></TrackButton> : null}
              {c.lock ? <TrackButton active={s.locked} label={`${s.locked ? L.unlock : L.lock} ${t.label}`} onClick={() => onLock(t.id)}>{s.locked ? <Lock /> : <LockOpen />}</TrackButton> : null}
            </span>
          </div>
          </Menu.Trigger>
          <Menu.Portal>
            {/* Sem devolver o foco à linha ao fechar: o campo de renomear abre e perderia o foco na hora. */}
            <Menu.Content className="mt-menu" collisionPadding={8} onCloseAutoFocus={(e) => { e.preventDefault(); const f = depois.current; depois.current = null; f?.(); }}>
              {t.renamable ? <MenuItem icon={<Pencil />} atalho="F2" onSelect={() => { depois.current = () => onEdit(t.id); }}>{L.rename}</MenuItem> : null}
              {!t.group ? <MenuItem icon={<SlidersHorizontal />} onSelect={() => onSelect(t.id, false)}>{L.open}</MenuItem> : null}
              {c.solo || c.mute || c.hide || c.lock ? <Menu.Separator className="mt-menu-sep" /> : null}
              {c.solo ? <MenuItem icon={<span className="mt-track-solo">S</span>} marcado={s.solo} onSelect={() => onSolo(t.id)}>{L.solo.replace(/ em$/, "")}</MenuItem> : null}
              {c.mute ? <MenuItem icon={s.muted ? <Volume2 /> : <VolumeX />} onSelect={() => onMute(t.id)}>{s.muted ? L.unmute : L.mute}</MenuItem> : null}
              {c.hide && onHide ? <MenuItem icon={<EyeOff />} onSelect={() => onHide(t.id)}>{L.hide}</MenuItem> : null}
              {c.lock ? <MenuItem icon={s.locked ? <LockOpen /> : <Lock />} onSelect={() => onLock(t.id)}>{s.locked ? L.unlock : L.lock}</MenuItem> : null}
              {menuExtra ? menuExtra(t.id) : null}
              {onDelete && !t.group ? <>
                <Menu.Separator className="mt-menu-sep" />
                <MenuItem icon={<Trash2 />} atalho="Del" perigo onSelect={() => onDelete(t.id)}>{L.remove}</MenuItem>
              </> : null}
            </Menu.Content>
          </Menu.Portal>
          </Menu.Root>
        );
      })}
    </div>
  );
});

/** Item do menu da linha para quem estende (`menuExtra`), no mesmo desenho dos itens próprios. */
export const TrackMenuItem = (p: { icon: React.ReactNode; atalho?: string; perigo?: boolean; marcado?: boolean; onSelect: () => void; children: React.ReactNode }) => <MenuItem {...p} />;
export const TrackMenuSeparator = () => <Menu.Separator className="mt-menu-sep" />;

function MenuItem({ icon, atalho, perigo, marcado, onSelect, children }: { icon: React.ReactNode; atalho?: string; perigo?: boolean; marcado?: boolean; onSelect: () => void; children: React.ReactNode }) {
  // O menu abre sob o ponteiro: o soltar do botão direito que o abriu (ou um clique duplo) caía no
  // item de baixo e o executava (o "Recortar" apagava o clipe). Logo depois de abrir, nada seleciona.
  const nasceu = React.useRef(performance.now());
  return (
    <Menu.Item className={cn("mt-menu-item", perigo && "is-danger")} data-marcado={marcado || undefined}
      onSelect={(e) => { if (performance.now() - nasceu.current < 300) { e.preventDefault(); return; } onSelect(); }}>
      <span aria-hidden className="mt-menu-icon">{icon}</span>
      <span className="flex-1">{children}</span>
      {atalho ? <kbd className="mt-menu-kbd">{atalho}</kbd> : null}
    </Menu.Item>
  );
}

/** Edição no lugar: Enter grava, Esc cancela, sair do campo grava. */
export function TrackRename({ value, label, onSave, onCancel }: { value: string; label: string; onSave: (n: string) => void; onCancel: () => void }) {
  const [text, setText] = React.useState(value);
  const done = React.useRef(false);
  const save = () => { if (done.current) return; done.current = true; if (text.trim() === value) onCancel(); else onSave(text); };
  return (
    <InlineEdit isEditing value={value} onStartEdit={() => {}} className="min-w-0 flex-1 [--ie-h:1.5rem]"
      onSave={async () => save()} onCancel={() => { done.current = true; onCancel(); }}>
      <input autoFocus aria-label={label} value={text} maxLength={40} onChange={(e) => setText(e.target.value)}
        onFocus={(e) => e.currentTarget.select()} onBlur={save} className="mt-track-input" />
    </InlineEdit>
  );
}

/** Botão de estado da faixa (solo, calar, esconder, travar): desligado só aparece no hover da linha. */
export function TrackButton({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} title={label} onClick={onClick} className="mt-track-button">
      {children}
    </button>
  );
}
