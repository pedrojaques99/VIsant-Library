"use client";

/*
 * Colhido do visant-board (components/admin/finance/FinanceTrendChart.tsx, com o
 * CustomChartTooltip e o ChartState dele). A versão canônica passa a viver aqui.
 */

import * as React from "react";
import { BarChart3 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";

/**
 * TrendChart — uma série no tempo (mês a mês, dia a dia), com a do período
 * anterior em cinza por trás quando a comparação está ligada.
 *
 * ── Por que existe ──────────────────────────────────────────────────────────
 * No board, faturamento e despesas eram o MESMO markup escrito duas vezes, com
 * diferença só na cor e na série. Duas cópias de um eixo é duas chances de um
 * ajuste pegar só metade da tela — e "receita e despesa lado a lado com escalas
 * que divergiram" é um gráfico que mente. Um componente, duas instâncias.
 *
 * ── Decisões que custaram caro ──────────────────────────────────────────────
 * 1. **Sem cor própria.** A série usa `var(--brand)` por padrão; o anterior usa
 *    `var(--muted-foreground)` a 20%. No board original era `hsl(var(--x))`, que
 *    só funciona quando o token é um trio HSL cru — num tema que emite a cor
 *    completa (oklch) a linha some sem erro nenhum. `var(--x)` funciona nos dois.
 * 2. **Sem `Card`.** O gráfico é a primitiva; quem usa decide a moldura. Um card
 *    embutido obrigava todo consumidor a ter o `card` do shadcn e brigava com
 *    a seção de quem já tem título.
 * 3. **Vazio e carregando no lugar do gráfico, com a mesma altura.** Mês sem dado
 *    lê "sem dados", não um eixo quebrado; carregar não empurra o layout.
 * 4. **Clique foca o ponto, menos no toque.** No celular o toque é do tooltip;
 *    roubar o toque para navegar faz o tooltip ser impossível de ler.
 * 5. **Movimento respeita `prefers-reduced-motion`.** O recharts anima a linha
 *    entrando por padrão; com a preferência ligada ela já nasce desenhada.
 */

export interface TrendPoint {
  /** Chave do ponto devolvida no clique (mês 1-12, dia, índice). */
  month: number;
  /** O que o eixo escreve ("Jan", "12"). */
  label: string;
  total: number;
  /** A série do período anterior, quando há comparação. */
  previousYearTotal?: number;
}

export interface TrendChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onClick"> {
  data: TrendPoint[];
  isLoading?: boolean;
  /** Cor da série. Padrão: a cor da marca. */
  stroke?: string;
  /** Liga a série cinza do período anterior (o controle mora fora: dois gráficos comparam juntos). */
  compare?: boolean;
  /** Nome da série atual e da anterior no tooltip ("2026", "2025"). */
  seriesName?: string;
  previousName?: string;
  /** Formata o eixo (curto). Padrão: BRL compacto ("R$ 25 mil"). */
  formatAxis?: (v: number) => string;
  /** Formata o tooltip (exato). Padrão: BRL. */
  formatValue?: (v: number) => string;
  /** Clique num ponto (ignorado em ponteiro grosso). */
  onPointClick?: (month: number) => void;
  emptyLabel?: string;
  /**
   * Teto do eixo Y. Dois gráficos lado a lado (receita e despesa) precisam do
   * MESMO teto: com escalas próprias, R$ 6 mil de despesa desenha tão alto quanto
   * R$ 46 mil de receita, e o olho compara a altura, não o rótulo do eixo.
   */
  yMax?: number;
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brl = (v: number) => BRL.format(v);
function brlCompacto(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const fmt = (n: number) => n.toFixed(1).replace(/\.0$/, "").replace(".", ",");
  // Compara o valor JÁ arredondado: 999.950 vira "1000,0 mil" se a faixa for
  // escolhida antes do arredondamento; o certo é "1 mi".
  const r1 = (n: number) => Math.round(n * 10) / 10;
  if (r1(abs / 1e6) >= 1000) return `${sign}R$ ${fmt(abs / 1e9)} bi`;
  if (r1(abs / 1e3) >= 1000) return `${sign}R$ ${fmt(abs / 1e6)} mi`;
  if (abs >= 1000) return `${sign}R$ ${fmt(abs / 1e3)} mil`;
  return `${sign}R$ ${Math.round(abs)}`;
}

function useMedia(query: string) {
  const [bate, setBate] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia(query);
    const ler = () => setBate(m.matches);
    ler();
    m.addEventListener("change", ler);
    return () => m.removeEventListener("change", ler);
  }, [query]);
  return bate;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string | number;
  formatValue: (v: number) => string;
}

function TrendTooltip({ active, payload, label, formatValue }: TooltipProps) {
  if (!active || !payload?.length) return null;
  // Rótulo só com número é dia do mês: "Dia 12" se lê, "12" parece valor.
  const titulo = typeof label === "string" && /^\d+$/.test(label) ? `Dia ${label}` : label;
  return (
    <div className="min-w-[180px] rounded-[var(--r-surface,0.75rem)] border border-[var(--border)] bg-[var(--popover)]/90 p-4 [box-shadow:var(--e-overlay,0_8px_24px_rgb(0_0_0/0.18))] backdrop-blur-md">
      <p className="mb-3 border-b border-[var(--border)]/50 pb-2 text-xs font-medium text-[var(--muted-foreground)]">{titulo}</p>
      <div className="flex flex-col gap-3">
        {payload.map((e) => (
          <div key={e.name} className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: e.color }} />
              {e.name}
            </span>
            <span className="text-lg font-semibold tabular-nums text-[var(--popover-foreground)]">{formatValue(e.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrendChart({
  data,
  isLoading = false,
  stroke = "var(--brand)",
  compare = false,
  seriesName = "Atual",
  previousName = "Anterior",
  formatAxis = brlCompacto,
  formatValue = brl,
  onPointClick,
  emptyLabel = "Sem dados neste período",
  yMax,
  className,
  ...props
}: TrendChartProps) {
  const toque = useMedia("(pointer: coarse)");
  const quieto = useMedia("(prefers-reduced-motion: reduce)");
  const tick = { fill: "currentColor", fontSize: toque ? 8 : 10, opacity: 0.5 };

  let corpo: React.ReactNode;
  if (isLoading) {
    corpo = (
      <div className="flex h-full w-full items-end gap-2 px-1 pb-6 pt-2" aria-hidden="true">
        {[40, 65, 50, 80, 60, 72, 45].map((h, i) => (
          <div key={i} className="flex-1 rounded-[var(--r-control,0.375rem)] bg-[var(--muted)] motion-safe:animate-pulse" style={{ height: `${h}%` }} />
        ))}
      </div>
    );
  } else if (!data.length) {
    corpo = (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
        <BarChart3 className="size-6 text-[var(--muted-foreground)]/40" strokeWidth={1.5} aria-hidden />
        <p className="text-xs text-[var(--muted-foreground)]">{emptyLabel}</p>
      </div>
    );
  } else {
    corpo = (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
          onClick={(state: unknown) => {
            if (toque || !onPointClick) return;
            const p = (state as { activePayload?: Array<{ payload?: TrendPoint }> } | null)?.activePayload?.[0]?.payload;
            if (p) onPointClick(p.month);
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--muted-foreground)" strokeOpacity={0.15} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} dy={10} interval={toque ? 1 : 0} />
          <YAxis axisLine={false} tickLine={false} tick={tick} dx={-5} tickFormatter={formatAxis} width={toque ? 48 : 64} domain={yMax ? [0, yMax] : undefined} />
          <Tooltip content={<TrendTooltip formatValue={formatValue} />} cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.3 }} />
          {compare ? (
            <Line type="monotone" dataKey="previousYearTotal" stroke="var(--muted-foreground)" strokeWidth={2} strokeOpacity={0.2}
              dot={false} activeDot={false} name={previousName} isAnimationActive={!quieto} />
          ) : null}
          <Line
            type="monotone"
            dataKey="total"
            stroke={stroke}
            strokeWidth={toque ? 2 : 3}
            dot={{ r: toque ? 2 : 3, fill: stroke, strokeWidth: 1.5, stroke: "var(--background)" }}
            activeDot={{ r: toque ? 4 : 5, fill: stroke, strokeWidth: 2, stroke: "var(--background)" }}
            name={seriesName}
            isAnimationActive={!quieto}
          />
        </LineChart>
      </ResponsiveContainer>
    );
  }

  return (
    <div className={cn("h-48 w-full sm:h-64", className)} {...props}>
      {corpo}
    </div>
  );
}
