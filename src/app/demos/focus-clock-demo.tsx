"use client";

/**
 * Os quatro relógios lado a lado, num ciclo de um minuto.
 *
 * No jogo o ciclo é de 25 ou 50 minutos, e numa vitrine isso é um quadro
 * parado: ninguém espera meia hora pra ver o ponteiro andar. Aqui o tempo corre
 * num ciclo curto (a mesma saída que o Ajustes do jogo usa nas miniaturas), e
 * quando chega a zero cada modelo toca o próprio alarme antes de recomeçar.
 *
 * O relógio da demo é da demo: o componente não conta tempo, só desenha o que
 * recebe. É isso que a cena tem de mostrar, então o `setInterval` mora aqui.
 * Obedece ao `useStageActive`: card fora da tela, tempo parado.
 */

import * as React from "react";

import { useStageActive } from "../stage";
import {
  FocusClock,
  type FocusClockCycle,
  type FocusClockModel,
} from "../../../registry/vintage/ui/focus-clock";

const TOTAL = 60;
const PAUSA_DO_ALARME = 3;
const MODELOS: { model: FocusClockModel; nome: string }[] = [
  { model: "quartz", nome: "Quartzo" },
  { model: "wind-up", nome: "Corda" },
  { model: "desk", nome: "Mesa" },
  { model: "hourglass", nome: "Ampulheta" },
];

export default function FocusClockDemo() {
  const ativo = useStageActive();
  const [t, setT] = React.useState(18);
  const [cycle, setCycle] = React.useState<FocusClockCycle>(25);
  const [sound, setSound] = React.useState(true);

  React.useEffect(() => {
    if (!ativo) return;
    const id = setInterval(() => setT((v) => (v + 1) % (TOTAL + PAUSA_DO_ALARME)), 1000);
    return () => clearInterval(id);
  }, [ativo]);

  const done = t >= TOTAL;
  const remaining = done ? 0 : TOTAL - t;

  return (
    <div className="flex h-full w-full items-end justify-center gap-6 pb-4">
      {MODELOS.map(({ model, nome }) => (
        <figure key={model} className="flex flex-col items-center gap-2">
          <FocusClock
            model={model}
            size={150}
            remaining={remaining}
            total={TOTAL}
            state={done ? "done" : "running"}
            cycle={cycle}
            onCycleChange={setCycle}
            sound={sound}
            onSoundChange={setSound}
            onStand={() => setT(0)}
          />
          <figcaption className="text-rotulo uppercase tracking-[0.14em] text-muted-foreground">
            {nome}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
