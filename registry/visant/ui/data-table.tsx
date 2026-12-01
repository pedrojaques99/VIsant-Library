'use client';

/*
 * Esta tabela é escrita contra a API v8 do TanStack Table (`getIsSelected`,
 * `toggleAllPageRowsSelected`, `ColumnDef` com genérico de duas casas). A v9
 * reorganizou tudo em features compostas e nada disso existe mais lá.
 *
 * Por isso a dependência do item vai PINADA em `^8.21.3` no `registry.json`.
 * Sem o pino o `shadcn add` instalava a última, e o projeto do cliente quebrava
 * no `tsc` com treze erros de tipo num arquivo que ele nunca abriu — foi assim
 * que o teste de instalação limpa acusou. Migrar pra v9 é trabalho de verdade;
 * o pino é o que impede o estrago enquanto isso não acontece.
 *
 * ── Sessão e URL são de quem usa ───────────────────────────────────────────
 *
 * A tabela não conhece framework nem autenticação. Quem instalou uma versão
 * anterior, que lia a sessão e escrevia `?sort=` sozinha, precisa passar as props.
 * Sem elas a edição fica desligada e a ordenação vive só no estado da tabela.
 *
 * A receita em Next, com `useSession`, `useRouter` e `useSearchParams`:
 *
 *   const [id, dir] = (params.get('sort') ?? '').split('.');
 *   <DataTable
 *     canEdit={session?.user?.role === 'admin'}
 *     initialSorting={id ? [{ id, desc: dir === 'desc' }] : undefined}
 *     onSortingChange={([s]) => {
 *       const q = new URLSearchParams(params.toString());
 *       if (s) q.set('sort', `${s.id}.${s.desc ? 'desc' : 'asc'}`);
 *       else q.delete('sort');
 *       router.replace(`?${q}`, { scroll: false });
 *     }}
 *   />
 */

import * as React from 'react';

import {
  type ColumnDef,
  type VisibilityState,
  type ColumnPinningState,
  type ColumnSizingState,
  type RowSelectionState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { InlineEdit } from './inline-edit';
import { Input } from '@/components/ui/input';
import {
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuCheckboxItem,
  ContextMenuShortcut,
  ContextMenuLabel,
} from '@/components/ui/context-menu';
import { ArrowUpDown, ArrowUp, ArrowDown, Trash, Columns, EyeOff, Copy, Search, Pin, PinOff, ArrowLeft, ArrowRight } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useMediaQuery } from '@/hooks/use-media-query';
import { Button } from '@/components/ui/button';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: TData) => void;
  className?: string;
  /** Compact style (px-3 py-2) for admin tables. Default true. */
  compact?: boolean;
  /**
   * Optional footer (e.g. <TableRow>...</TableRow>). Como função, recebe o
   * número de colunas VISÍVEIS — use pra `colSpan`. Um `colSpan={100}` fixo
   * cria 100 colunas: com `resizeKey` (table-fixed) as fantasmas dividem a
   * sobra com a coluna primária, que encolhe até quase sumir.
   */
  footer?: React.ReactNode | ((visibleColumnCount: number) => React.ReactNode);
  /** Optional callback for deleting a row via context menu */
  onDeleteRow?: (row: TData) => void;
  onDuplicateRow?: (row: TData) => void;
  /** Optional extra context-menu items rendered at the top of the row menu. */
  renderRowContextMenu?: (row: TData) => React.ReactNode;
  /** Enable a leading checkbox column with shift-click range selection. */
  enableRowSelection?: boolean;
  /** Stable row id (e.g. the issue id) so selection survives re-sorts/refetches. */
  getRowId?: (row: TData) => string;
  /** Rendered above the table when ≥1 row is selected. */
  renderBatchBar?: (selected: TData[], clear: () => void) => React.ReactNode;
  /**
   * The ID of the column that should be treated as "primary".
   * This column will have width: auto (hug content/fill) and take remaining space.
   */
  primaryColumnId?: string;
  /** Optional callback for updating a cell value inline (only for admins) */
  onCellUpdate?: (row: TData, columnId: string, value: any) => Promise<void>;
  initialColumnVisibility?: VisibilityState;
  /**
   * Initial column pinning (e.g. `{ right: ['actions'] }` to freeze an actions
   * column to the right edge). Opt-in — admin tables are unaffected when omitted.
   */
  initialColumnPinning?: ColumnPinningState;
  /**
   * Desliga a ordenação por cabeçalho. Use quando a tela já tem um controle de
   * ordenação próprio — dois eixos de ordenação sobre a mesma tabela se
   * contradizem (o controle externo continua dizendo "Prazo" enquanto a tabela
   * já reordenou por outra coluna).
   */
  disableSorting?: boolean;
  /** Ordenação com que a tabela nasce. */
  initialSorting?: SortingState;
  /** Avisa cada mudança de ordenação, para gravar na URL ou no servidor. */
  onSortingChange?: (sorting: SortingState) => void;
  /**
   * Libera a edição inline das colunas com `meta.editable` (precisa de
   * `onCellUpdate`). Desligada por padrão: a permissão é decisão de quem usa.
   */
  canEdit?: boolean;
  /**
   * Title for the table toolbar (optional)
   */
  title?: string;
  /**
   * Optional initial page size. Default 20.
   */
  pageSize?: number;
  /**
   * Sem paginação: mostra TODAS as linhas e esconde os controles. Default false.
   * (Antes só escondia os botões e a tabela seguia cortando em `pageSize`.)
   */
  hidePagination?: boolean;
  /**
   * Hide the built-in toolbar search box. Use when the parent already provides
   * its own search input feeding the data (avoids two competing search fields).
   * Default false.
   */
  hideToolbarSearch?: boolean;
  /**
   * Render the batch action bar in normal flow (full-width, wraps and pushes the
   * table down) instead of the default absolute overlay. Only safe when the
   * toolbar search is hidden; otherwise the bar collides with the search box.
   * Default false (absolute overlay).
   */
  batchBarInFlow?: boolean;
  /**
   * Liga o redimensionamento de coluna (alça no cabeçalho; duplo clique volta
   * ao padrão) e guarda as larguras no navegador sob esta chave. A tabela passa
   * a `table-fixed`: a largura é de quem usa, não do conteúdo — e por isso
   * editar uma célula não empurra a coluna nem refaz o layout da tabela. A
   * coluna `primaryColumnId` fica com a sobra do contêiner.
   */
  resizeKey?: string;
}

const SIZE_STORE_PREFIX = 'dt-col-size:';

function lerLarguras(key?: string): ColumnSizingState {
  if (!key || typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SIZE_STORE_PREFIX + key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function DataTable<TData, TValue>({
  columns,
  data,
  isLoading = false,
  emptyMessage = 'Nenhum resultado.',
  onRowClick,
  className,
  compact = true,
  footer,
  onDeleteRow,
  onDuplicateRow,
  renderRowContextMenu,
  enableRowSelection = false,
  getRowId,
  renderBatchBar,
  primaryColumnId,
  onCellUpdate,
  initialColumnVisibility = {},
  initialColumnPinning,
  disableSorting = false,
  initialSorting = [],
  onSortingChange,
  canEdit = false,
  title,
  pageSize = 20,
  hidePagination = false,
  hideToolbarSearch = false,
  batchBarInFlow = false,
  resizeKey,
}: DataTableProps<TData, TValue>) {
  const resizable = !!resizeKey;
  const [columnSizing, setColumnSizing] = React.useState<ColumnSizingState>(() => lerLarguras(resizeKey));
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(initialColumnVisibility);
  const [columnPinning, setColumnPinning] = React.useState<ColumnPinningState>(initialColumnPinning ?? {});

  // Simplified Width State: Default to "Fit" (true) on Desktop, always false on Mobile
  const isMobile = useMediaQuery('(max-width: 768px)');

  // Só avisa quando muda: o estado com que a tabela nasceu já é de quem passou.
  const ordenacaoAvisada = React.useRef(sorting);
  React.useEffect(() => {
    if (ordenacaoAvisada.current === sorting) return;
    ordenacaoAvisada.current = sorting;
    onSortingChange?.(sorting);
  }, [sorting, onSortingChange]);

  const [globalFilter, setGlobalFilter] = React.useState('');
  const [editingCell, setEditingCell] = React.useState<{ rowId: string; colId: string } | null>(null);
  const [tempValue, setTempValue] = React.useState<any>(null);
  const [undoToast, setUndoToast] = React.useState<string | null>(null);

  // Undo stack: stores previous values before onCellUpdate commits them
  type UndoEntry = { row: TData; columnId: string; oldValue: any; label: string };
  const undoStack = React.useRef<UndoEntry[]>([]);
  const previousValue = React.useRef<any>(null);

  const pushUndo = React.useCallback((entry: UndoEntry) => {
    undoStack.current = [...undoStack.current.slice(-19), entry]; // keep last 20
  }, []);

  const handleUndo = React.useCallback(async () => {
    if (!onCellUpdate || undoStack.current.length === 0) return;
    const entry = undoStack.current[undoStack.current.length - 1]!;
    undoStack.current = undoStack.current.slice(0, -1);
    await onCellUpdate(entry.row, entry.columnId, entry.oldValue);
    setUndoToast(`Desfeito: ${entry.label}`);
    setTimeout(() => setUndoToast(null), 2200);
  }, [onCellUpdate]);

  // Shift+Scroll → horizontal scroll; Ctrl+Z → undo
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.shiftKey && e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  React.useEffect(() => {
    if (!onCellUpdate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        // Digitando numa célula, Ctrl+Z é do TEXTO. Sem esta guarda a tabela
        // roubava o undo nativo do campo e revertia a célula anterior inteira
        // no lugar de apagar a última letra. (O GlobalUndoListener já tinha a
        // guarda; esta pilha local não.)
        const focado = document.activeElement;
        if (
          focado?.tagName === 'INPUT' ||
          focado?.tagName === 'TEXTAREA' ||
          (focado as HTMLElement | null)?.isContentEditable
        ) {
          return;
        }
        // Só consome o atalho se HÁ o que desfazer aqui. Com a pilha vazia o
        // preventDefault incondicional roubava o Ctrl+Z do GlobalUndoListener
        // (que escuta em `window`, depois deste `document` no bubbling) e o
        // usuário perdia o undo da seção. Undo mais local vence, mas só quando
        // tem o que desfazer.
        if (undoStack.current.length === 0) return;
        e.preventDefault();
        handleUndo();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onCellUpdate, handleUndo]);

  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const lastSelectedIndex = React.useRef<number | null>(null);

  // Shift-click selects the range between the last toggled row and this one.
  const handleSelectClick = React.useCallback(
    (e: React.MouseEvent, row: any, rows: any[]) => {
      const idx = rows.findIndex((r) => r.id === row.id);
      const want = !row.getIsSelected();
      if (e.shiftKey && lastSelectedIndex.current !== null && idx !== -1) {
        const a = Math.min(lastSelectedIndex.current, idx);
        const b = Math.max(lastSelectedIndex.current, idx);
        for (let i = a; i <= b; i++) rows[i]?.toggleSelected(want);
      } else {
        row.toggleSelected(want);
      }
      lastSelectedIndex.current = idx;
    },
    []
  );

  const tableColumns = React.useMemo<ColumnDef<TData, TValue>[]>(() => {
    if (!enableRowSelection) return columns;
    const selectCol: ColumnDef<TData, TValue> = {
      id: '__select',
      enableSorting: false,
      enableHiding: false,
      size: 36,
      enableResizing: false,
      header: ({ table }) => (
        <div className="px-1" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() ? 'indeterminate' : false)
            }
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="Selecionar todos"
          />
        </div>
      ),
      cell: ({ row, table }) => (
        <div
          className="px-1"
          onClick={(e) => {
            e.stopPropagation();
            handleSelectClick(e, row, table.getRowModel().rows);
          }}
        >
          <Checkbox
            checked={row.getIsSelected()}
            aria-label="Selecionar linha"
            className="pointer-events-none"
          />
        </div>
      ),
    };
    return [selectCol, ...columns];
  }, [columns, enableRowSelection, handleSelectClick]);

  // Mobile: colunas marcadas com `meta.hideOnMobile` somem — menos scroll
  // horizontal por linha. Não toca no estado base: voltando ao desktop, a
  // visibilidade escolhida pelo usuário reaparece intacta.
  // <640 (sm), NÃO o isMobile de 768 acima: 640–768 é "desktop" pro resto
  // do app e o comportamento ali não pode mudar.
  const isNarrow = useMediaQuery('(max-width: 639px)');
  const effectiveColumnVisibility = React.useMemo<VisibilityState>(() => {
    if (!isNarrow) return columnVisibility;
    const forced: VisibilityState = {};
    for (const col of tableColumns) {
      if ((col.meta as any)?.hideOnMobile) {
        const id = col.id ?? (col as any).accessorKey;
        if (id) forced[id] = false;
      }
    }
    return { ...columnVisibility, ...forced };
  }, [isNarrow, columnVisibility, tableColumns]);

  /*
   * Largura da coluna primária no modo fixo: a SOBRA do contêiner (medido),
   * nunca menos que o `size` dela, até alguém arrastá-la. Entra no estado do
   * tanstack porque o arrasto parte de `getSize()`: com a sobra só no CSS, o
   * arrasto partia do `size` padrão e não da largura na tela, e a coluna pulava.
   */
  const [larguraUtil, setLarguraUtil] = React.useState(0);
  React.useEffect(() => {
    const el = scrollContainerRef.current;
    if (!resizable || !el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setLarguraUtil(Math.floor(e!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [resizable]);
  const sizingEfetivo = React.useMemo<ColumnSizingState>(() => {
    if (!resizable || !primaryColumnId || columnSizing[primaryColumnId] != null) return columnSizing;
    const idDe = (c: ColumnDef<TData, TValue>) => c.id ?? ((c as any).accessorKey as string | undefined);
    let outras = 0;
    let base = 150;
    for (const c of tableColumns) {
      const id = idDe(c);
      if (!id || effectiveColumnVisibility[id] === false) continue;
      const tam = columnSizing[id] ?? c.size ?? 150;
      if (id === primaryColumnId) base = c.size ?? 150;
      else outras += tam;
    }
    return { ...columnSizing, [primaryColumnId]: Math.max(base, larguraUtil - outras) };
  }, [resizable, primaryColumnId, columnSizing, tableColumns, effectiveColumnVisibility, larguraUtil]);
  const onColumnSizingChange = React.useCallback(
    (updater: ColumnSizingState | ((old: ColumnSizingState) => ColumnSizingState)) => {
      setColumnSizing((userAtual) => {
        const proximo = typeof updater === 'function' ? updater(sizingEfetivo) : updater;
        // A primária calculada não vira escolha do usuário só porque OUTRA
        // coluna foi arrastada; senão ela congelaria e pararia de seguir a tela.
        if (
          primaryColumnId &&
          userAtual[primaryColumnId] == null &&
          proximo[primaryColumnId] === sizingEfetivo[primaryColumnId]
        ) {
          const { [primaryColumnId]: _calc, ...resto } = proximo;
          return resto;
        }
        return proximo;
      });
    },
    [sizingEfetivo, primaryColumnId]
  );

  const table = useReactTable({
    data,
    columns: tableColumns,
    ...(getRowId ? { getRowId } : {}),
    enableRowSelection,
    enableSorting: !disableSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // `manualPagination` (relido a cada render) e não tirar o
    // `getPaginationRowModel`: o tanstack guarda esse na 1ª chamada.
    manualPagination: hidePagination,
    enableColumnResizing: resizable,
    columnResizeMode: 'onChange',
    onColumnSizingChange,
    state: {
      sorting,
      columnVisibility: effectiveColumnVisibility,
      globalFilter,
      columnPinning,
      rowSelection,
      columnSizing: sizingEfetivo,
    },
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    onColumnPinningChange: setColumnPinning,
    initialState: {
      pagination: {
        pageSize: pageSize,
      },
    },
  });

  // Grava as larguras só quando o arrasto TERMINA (localStorage é síncrono).
  const resizingNow = table.getState().columnSizingInfo.isResizingColumn;
  React.useEffect(() => {
    if (!resizeKey || resizingNow) return;
    try {
      window.localStorage.setItem(SIZE_STORE_PREFIX + resizeKey, JSON.stringify(columnSizing));
    } catch {
      /* sem storage: a largura só não sobrevive ao recarregar */
    }
  }, [resizeKey, resizingNow, columnSizing]);

  const cellClass = compact ? 'px-3 py-2' : 'p-4';
  const headClass = compact ? 'px-3 py-2' : 'p-4';

  // Loading não apaga a moldura: o <thead> tem os headers de coluna (estáticos,
  // vêm de `columns`) e a toolbar/título são conhecidos antes do dado. Só o
  // corpo vira skeleton rows — a tabela já "parece" a final, sem spinner solto.
  const skeletonRowCount = Math.min(pageSize, 8);
  // Larguras variadas por coluna (determinístico) pra não virar um grid de
  // barras idênticas — lê como dado tabular de verdade.
  const SKELETON_WIDTHS = ['70%', '45%', '85%', '55%', '35%', '65%'];

  return (
    <div className={cn('space-y-2 relative', className)}>
      {/* Undo toast */}
      {undoToast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span className="text-muted-foreground">{undoToast}</span>
          {undoStack.current.length > 0 && (
            <button
              className="text-foreground font-medium hover:underline underline-offset-2"
              onClick={handleUndo}
            >
              Desfazer mais
            </button>
          )}
        </div>
      )}
      {/* Table Toolbar - Hidden on Mobile if empty, or just hides the toggle */}
      {(title || !hideToolbarSearch || (enableRowSelection && renderBatchBar)) && (
      <div className="relative flex items-center justify-between gap-2">
        {title && <h3 className="font-semibold text-sm">{title}</h3>}

        {/* Built-in search — skip when the parent owns search (hideToolbarSearch). */}
        {!hideToolbarSearch && (
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Pesquisar..."
                value={globalFilter ?? ''}
                onChange={(event) => setGlobalFilter(event.target.value)}
                className="h-8 pointer-coarse:h-11 w-[150px] lg:w-[200px] pl-8 text-xs bg-background/50"
              />
            </div>
          </div>
        )}

        {/* Batch action bar. Default: absolute overlay (zero flow space, never
            shifts the toolbar — safe alongside a visible search box). Opt-in
            `batchBarInFlow` renders it full-width in normal flow, which wraps
            cleanly on mobile but must only be used when the search is hidden. */}
        {enableRowSelection && renderBatchBar && table.getSelectedRowModel().rows.length > 0 && (
          <div className={cn(batchBarInFlow ? "w-full min-w-0 z-30" : "absolute inset-x-0 top-1/2 -translate-y-1/2 z-30")}>
            {renderBatchBar(
              table.getSelectedRowModel().rows.map((r) => r.original),
              () => table.resetRowSelection()
            )}
          </div>
        )}
      </div>
      )}

      <div
        ref={scrollContainerRef}
        className={cn(
          // SEM `group` aqui: `group-hover` sem nome casa com QUALQUER
          // ancestral `.group`, e com o contêiner sendo um, entrar na tabela
          // acendia a seta de TODAS as colunas e a ação escondida de TODAS as
          // linhas. O `group` mora na linha do corpo.
          'relative w-full max-w-full min-w-0 overflow-x-auto overflow-y-auto max-h-[calc(100vh-10rem)] rounded-md border touch-pan-x touch-pan-y',
          // Custom Scrollbar for better UX
          'scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent'
        )}
      >
        <table
          className={cn(
            'w-full caption-bottom text-sm',
            resizable ? 'table-fixed' : 'table-auto min-w-full w-max'
          )}
          // Largura EXATA da soma: com `w-full`, tabela mais estreita que a
          // tela esticava as colunas e a largura escolhida não ficava.
          style={resizable ? { width: table.getTotalSize() } : undefined}
        >
          <TableHeader className="sticky top-0 z-20">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="bg-background hover:bg-background group/row"
              >
                {headerGroup.headers.map((header) => {
                  /*
                    O invólucro do header só é <button> quando a coluna ORDENA.
                    Era sempre botão, e isso punha um <button> em volta do
                    header da coluna de seleção — cujo conteúdo é um <Checkbox>,
                    que no Radix também é <button>. Botão dentro de botão é HTML
                    inválido: o React derrubava um "hydration error" no console
                    de toda tela com DataTable + seleção, e o navegador é livre
                    para remontar a árvore como quiser.

                    De quebra, a coluna de ações parava de se anunciar como
                    botão para o leitor de tela — botão que não faz nada.
                  */
                  const canSort = header.column.getCanSort();
                  const triggerClass = cn(
                    'group/sort relative flex w-full min-w-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors',
                    canSort && 'cursor-pointer hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-3.5'
                  );
                  const headerBody = (
                    <>
                      <span className="truncate">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </span>
                      {canSort && (
                        <span
                          className={cn(
                            'ml-1 inline-flex h-3.5 w-3.5 items-center justify-center text-xs transition-[color,opacity]',
                            header.column.getIsSorted()
                              ? 'text-foreground opacity-100'
                              : 'text-muted-foreground/40 opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100'
                          )}
                        >
                          {header.column.getIsSorted() === 'asc' && <ArrowUp className="h-3 w-3" />}
                          {header.column.getIsSorted() === 'desc' && (
                            <ArrowDown className="h-3 w-3" />
                          )}
                          {!header.column.getIsSorted() && (
                            <ArrowUpDown className="h-3 w-3 opacity-60" />
                          )}
                        </span>
                      )}
                      {header.column.getIsPinned() && (
                        <Pin className="h-3 w-3 ml-1 text-primary opacity-60" fill="currentColor" />
                      )}
                    </>
                  );

                  return (
                  <TableHead
                    key={header.id}
                    className={cn(
                      'relative transition-[background-color,box-shadow] duration-200',
                      headClass,
                      header.column.getIsPinned() && "z-20 bg-background/95 backdrop-blur-sm",
                      header.column.getIsPinned() === 'left' && "sticky left-0 shadow-[1px_0_0_0_hsl(var(--border))]",
                      header.column.getIsPinned() === 'right' && "sticky right-0 shadow-[-1px_0_0_0_hsl(var(--border))]"
                    )}
                    style={{
                      left: header.column.getIsPinned() === 'left' ? header.column.getStart('left') : undefined,
                      right: header.column.getIsPinned() === 'right' ? header.column.getAfter('right') : undefined,
                      width: resizable
                        ? header.column.getSize()
                        : header.column.columnDef.size !== 150 ? header.column.getSize() : undefined,
                      minWidth: header.column.columnDef.minSize
                    }}
                  >
                    {resizable && header.column.getCanResize() && (
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label="Redimensionar coluna"
                        title="Arraste para redimensionar · duplo clique volta ao padrão"
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={() => header.column.resetSize()}
                        className={cn(
                          'absolute right-0 top-0 z-10 h-full w-2 cursor-col-resize select-none touch-none',
                          'after:absolute after:right-0 after:top-1/4 after:h-1/2 after:w-px after:bg-border after:transition-colors',
                          'hover:after:bg-foreground/50',
                          header.column.getIsResizing() && 'after:bg-primary hover:after:bg-primary'
                        )}
                      />
                    )}
                    {header.isPlaceholder ? null : (
                      <ContextMenu>
                        <ContextMenuTrigger asChild>
                          <div className="flex h-full items-center">
                            {canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className={triggerClass}
                              >
                                {headerBody}
                              </button>
                            ) : (
                              <div className={triggerClass}>{headerBody}</div>
                            )}
                          </div>
                        </ContextMenuTrigger>
                        <ContextMenuContent>
                          <ContextMenuLabel>Opções da Coluna</ContextMenuLabel>
                          <ContextMenuSeparator />

                          <ContextMenuSub>
                            <ContextMenuSubTrigger>
                              <Pin className="mr-2 h-4 w-4" />
                              Fixar / Congelar
                            </ContextMenuSubTrigger>
                            <ContextMenuSubContent className="w-48">
                              <ContextMenuItem
                                onClick={() => header.column.pin('left')}
                                disabled={header.column.getIsPinned() === 'left'}
                              >
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Fixar à Esquerda
                              </ContextMenuItem>
                              <ContextMenuItem
                                onClick={() => header.column.pin('right')}
                                disabled={header.column.getIsPinned() === 'right'}
                              >
                                <ArrowRight className="mr-2 h-4 w-4" />
                                Fixar à Direita
                              </ContextMenuItem>
                              {header.column.getIsPinned() && (
                                <>
                                  <ContextMenuSeparator />
                                  <ContextMenuItem onClick={() => header.column.pin(false)}>
                                    <PinOff className="mr-2 h-4 w-4" />
                                    Desafixar
                                  </ContextMenuItem>
                                </>
                              )}
                            </ContextMenuSubContent>
                          </ContextMenuSub>

                          <ContextMenuSeparator />
                          {header.column.getCanSort() && (
                            <>
                              <ContextMenuItem onClick={() => header.column.toggleSorting(false)}>
                                <ArrowUp className="mr-2 h-4 w-4" />
                                Ordem Crescente
                              </ContextMenuItem>
                              <ContextMenuItem onClick={() => header.column.toggleSorting(true)}>
                                <ArrowDown className="mr-2 h-4 w-4" />
                                Ordem Decrescente
                              </ContextMenuItem>
                              <ContextMenuItem onClick={() => header.column.clearSorting()}>
                                <ArrowUpDown className="mr-2 h-4 w-4" />
                                Limpar Ordenação
                              </ContextMenuItem>
                              <ContextMenuSeparator />
                            </>
                          )}
                          {header.column.getCanHide() && (
                            <ContextMenuItem onClick={() => header.column.toggleVisibility(false)}>
                              <EyeOff className="mr-2 h-4 w-4" />
                              Esconder Coluna
                            </ContextMenuItem>
                          )}
                        </ContextMenuContent>
                      </ContextMenu>
                    )}
                  </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: skeletonRowCount }).map((_, i) => (
                <TableRow key={`sk-${i}`} className="hover:bg-transparent">
                  {table.getVisibleLeafColumns().map((col, ci) => (
                    <TableCell key={col.id} className={cellClass}>
                      <Skeleton
                        className="h-4"
                        style={{ width: SKELETON_WIDTHS[(i + ci) % SKELETON_WIDTHS.length] }}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : !table.getRowModel().rows?.length ? (
              <TableRow>
                <TableCell
                  colSpan={table.getVisibleLeafColumns().length}
                  className={cn('h-24 text-center text-muted-foreground', cellClass)}
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <ContextMenu key={row.id}>
                  <ContextMenuTrigger asChild>
                    <TableRow
                      data-state={row.getIsSelected() && 'selected'}
                      className={cn(
                        onRowClick && 'cursor-pointer',
                        'group hover:bg-muted/30 transition-colors'
                      )}
                      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                      onKeyDown={
                        onRowClick
                          ? (e) => {
                            if (e.key !== 'Enter' && e.key !== ' ') return;
                            e.preventDefault();
                            onRowClick(row.original);
                          }
                          : undefined
                      }
                      tabIndex={onRowClick ? 0 : undefined}
                      role={onRowClick ? 'button' : undefined}
                    >
                      {row.getVisibleCells().map((cell) => {
                        const isEditable = canEdit && !!onCellUpdate && (cell.column.columnDef.meta as any)?.editable;
                        const isEditing = editingCell?.rowId === row.id && editingCell.colId === cell.id;

                        return (
                          <TableCell
                            key={cell.id}
                            className={cn(
                              cellClass,
                              'overflow-hidden transition-[background-color,box-shadow] duration-200',
                              cell.column.getIsPinned() && "z-10 bg-background/95 backdrop-blur-sm",
                              cell.column.getIsPinned() === 'left' && "sticky left-0 shadow-[1px_0_0_0_hsl(var(--border))]",
                              cell.column.getIsPinned() === 'right' && "sticky right-0 shadow-[-1px_0_0_0_hsl(var(--border))]",
                              isEditable && "cursor-text"
                            )}
                            style={{
                              left: cell.column.getIsPinned() === 'left' ? cell.column.getStart('left') : undefined,
                              right: cell.column.getIsPinned() === 'right' ? cell.column.getAfter('right') : undefined,
                            }}
                            onClick={(e) => {
                              if (isEditable) e.stopPropagation();
                            }}
                          >
                            {isEditable ? (
                              <InlineEdit
                                value={flexRender(cell.column.columnDef.cell, cell.getContext())}
                                isEditing={isEditing}
                                onStartEdit={() => {
                                  previousValue.current = cell.getValue();
                                  setEditingCell({ rowId: row.id, colId: cell.id });
                                  setTempValue(cell.getValue());
                                }}
                                onSave={async () => {
                                  if (tempValue !== previousValue.current) {
                                    pushUndo({
                                      row: row.original,
                                      columnId: cell.column.id,
                                      oldValue: previousValue.current,
                                      label: `${cell.column.id}: ${String(previousValue.current ?? '–')}`,
                                    });
                                  }
                                  await onCellUpdate(row.original, cell.column.id, tempValue);
                                  setEditingCell(null);
                                }}
                                onCancel={() => setEditingCell(null)}
                              >
                                <Input
                                  value={tempValue ?? ''}
                                  onChange={(e) => setTempValue(e.target.value)}
                                  onBlur={async () => {
                                    if (tempValue !== previousValue.current) {
                                      pushUndo({
                                        row: row.original,
                                        columnId: cell.column.id,
                                        oldValue: previousValue.current,
                                        label: `${cell.column.id}: ${String(previousValue.current ?? '–')}`,
                                      });
                                      await onCellUpdate(row.original, cell.column.id, tempValue);
                                    }
                                    setEditingCell(null);
                                  }}
                                  className="h-7 text-xs"
                                  autoFocus
                                />
                              </InlineEdit>
                            ) : (
                              flexRender(cell.column.columnDef.cell, cell.getContext())
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  </ContextMenuTrigger>
                  <ContextMenuContent className="w-64">
                    {renderRowContextMenu && (
                      <>
                        {renderRowContextMenu(row.original)}
                        <ContextMenuSeparator />
                      </>
                    )}
                    <ContextMenuItem
                      onClick={() => {
                        if (typeof navigator !== 'undefined') {
                          navigator.clipboard.writeText(JSON.stringify(row.original, null, 2));
                        }
                      }}
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Copiar Dados (JSON)
                    </ContextMenuItem>
                    {onDuplicateRow && (
                      <ContextMenuItem onClick={() => onDuplicateRow(row.original)}>
                        <Copy className="mr-2 h-4 w-4" />
                        Duplicar linha
                      </ContextMenuItem>
                    )}
                    <ContextMenuSeparator />
                    {onDeleteRow && (
                      <>
                        <ContextMenuItem
                          className="text-destructive focus:text-destructive focus:bg-destructive/10"
                          onClick={() => onDeleteRow(row.original)}
                        >
                          <Trash className="mr-2 h-4 w-4" />
                          Apagar linha
                          <ContextMenuShortcut>DEL</ContextMenuShortcut>
                        </ContextMenuItem>
                        <ContextMenuSeparator />
                      </>
                    )}
                    <ContextMenuSub>
                      <ContextMenuSubTrigger>
                        <Columns className="mr-2 h-4 w-4" />
                        Colunas
                      </ContextMenuSubTrigger>
                      <ContextMenuSubContent className="w-48">
                        {table
                          .getAllColumns()
                          .filter((column) => column.getCanHide())
                          // No mobile, colunas forçadas por hideOnMobile saem do
                          // menu: o toggle gravaria no estado base sem efeito
                          // visível (checkbox que "não funciona").
                          .filter((column) => !(isNarrow && (column.columnDef.meta as any)?.hideOnMobile))
                          .map((column) => {
                            return (
                              <ContextMenuCheckboxItem
                                key={column.id}
                                className="capitalize"
                                checked={column.getIsVisible()}
                                onCheckedChange={(value) =>
                                  column.toggleVisibility(!!value)
                                }
                              >
                                {typeof column.columnDef.header === 'string'
                                  ? column.columnDef.header
                                  : column.id}
                              </ContextMenuCheckboxItem>
                            );
                          })}
                      </ContextMenuSubContent>
                    </ContextMenuSub>
                  </ContextMenuContent>
                </ContextMenu>
              ))
            )}
          </TableBody>
          {footer && (
            <TableFooter>
              {typeof footer === 'function' ? footer(table.getVisibleLeafColumns().length) : footer}
            </TableFooter>
          )}
        </table>
      </div>

      {!hidePagination && table.getPageCount() > 1 && (
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex-1 text-xs text-muted-foreground whitespace-nowrap">
            {table.getFilteredRowModel().rows.length} total • Pág. {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">
              <Button
                variant="outline"
                className="hidden h-7 w-7 p-0 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Primeira página</span>
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="h-7 w-7 p-0"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Página anterior</span>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="h-7 w-7 p-0"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Próxima página</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="hidden h-7 w-7 p-0 lg:flex"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Última página</span>
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
            <select
              value={table.getState().pagination.pageSize}
              onChange={e => {
                table.setPageSize(Number(e.target.value))
              }}
              className="h-7 rounded-md border border-input bg-background px-2 py-1 text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {[20, 30, 40, 50].map(pageSize => (
                <option key={pageSize} value={pageSize}>
                  {pageSize} / pág
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
