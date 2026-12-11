"use client";

/**
 * O crachá de uma marca no topo do painel dela: monograma, o nível em que a
 * marca está, o nome (clique pra renomear), uma linha de voz, a paleta em
 * bolinhas e três fatos no rodapé. A paleta entra por `children`: é coisa de
 * marca, não do crachá.
 */

import * as React from "react";

import { IdCard } from "../../../registry/visant/ui/id-card";

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PALETA = ["bg-[var(--brand)]", "bg-foreground", "bg-muted-foreground", "bg-accent", "bg-muted"];

export default function IdCardDemo() {
  const [nome, setNome] = React.useState("Aurora Coffee");
  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <IdCard
        density="compact"
        className="w-full max-w-[34rem]"
        media={
          <div className="flex size-14 items-center justify-center rounded-[var(--r-control,0.5rem)] bg-muted text-xl font-semibold text-foreground">
            A
          </div>
        }
        kicker="Sistema"
        title={{ name: "nome", label: "Nome", value: nome, maxLength: 60 }}
        description="Café de origem, torra da semana. Três peças saíram este mês."
        onSave={async (_campo, valor) => {
          await espera(500);
          if (!valor) throw new Error("O nome não pode ficar vazio.");
          setNome(valor);
        }}
        action={
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="inline-flex h-8 items-center rounded-[var(--r-control,0.5rem)] border border-border px-3 text-sm text-foreground hover:bg-muted"
          >
            Ver guidelines
          </a>
        }
        meta={[
          { label: "Cores", value: "8" },
          { label: "Fontes", value: "Fraunces · Inter" },
          { label: "Voz", value: "Calorosa · direta" },
        ]}
      >
        <div className="flex items-center gap-1.5" role="img" aria-label="Paleta">
          {PALETA.map((c) => (
            <span key={c} className={`size-4 rounded-full ring-1 ring-inset ring-border ${c}`} />
          ))}
        </div>
      </IdCard>
    </div>
  );
}
