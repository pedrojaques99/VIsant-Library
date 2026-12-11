"use client";

/**
 * Faturamento mês a mês de 2026 contra 2025, como mora no financeiro do board.
 *
 * O botão liga e desliga o ano anterior: é a comparação que dá sentido à linha.
 * Números de mentira, determinísticos (servidor e cliente desenham igual), com
 * uma história plausível: dezembro de 2025 foi forte e 2026 cresce a partir de abril.
 */

import * as React from "react";

import { TrendChart, type TrendPoint } from "../../../registry/visant/ui/trend-chart";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const ATUAL = [18400, 21200, 19800, 26500, 31200, 29800, 34600, 38100, 36900, 42300, 46800, 0];
const ANTERIOR = [15200, 16900, 18100, 17600, 20400, 22800, 21900, 24700, 26300, 27100, 30500, 41200];

// Dezembro ainda não fechou: o ponto fica fora da série atual, mas o ano anterior tem.
const DADOS: TrendPoint[] = MESES.slice(0, 11).map((label, i) => ({
  month: i + 1,
  label,
  total: ATUAL[i]!,
  previousYearTotal: ANTERIOR[i]!,
}));

export default function TrendChartDemo() {
  const [comparar, setComparar] = React.useState(true);
  return (
    <div className="flex h-full w-full flex-col gap-4 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[var(--muted-foreground)]">Faturamento 2026</span>
          <span className="text-2xl font-semibold tabular-nums text-[var(--foreground)]">R$ 347,6 mil</span>
        </div>
        <button
          type="button"
          aria-pressed={comparar}
          onClick={() => setComparar((v) => !v)}
          className="alvo-toque h-8 rounded-[var(--r-pill)] border border-[var(--border)] px-3 text-xs font-medium text-[var(--foreground)] [transition:background-color_var(--dur-fast)_var(--ease-out)] aria-pressed:bg-[var(--muted)] focus-visible:outline-none focus-visible:[box-shadow:var(--focus)]"
        >
          {comparar ? "Comparando com 2025" : "Comparar com 2025"}
        </button>
      </div>
      <TrendChart
        className="min-h-0 flex-1"
        data={DADOS}
        compare={comparar}
        seriesName="2026"
        previousName="2025"
      />
    </div>
  );
}
