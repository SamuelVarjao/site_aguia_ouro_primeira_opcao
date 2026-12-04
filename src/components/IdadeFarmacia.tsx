"use client";

import { useEffect, useState } from "react";
import {
  calcularIdadeFarmacia,
  idadeFarmaciaPorExtenso,
} from "@/lib/idadeFarmacia";

type Props = {
  /** `false` imprime só o número ("38"); o padrão inclui "anos". */
  comUnidade?: boolean;
};

/**
 * Idade da farmácia em anos completos.
 *
 * O site é exportado estático, então o número gravado no HTML é o do build e
 * envelheceria até o próximo deploy. Por isso o componente faz as duas coisas:
 *
 *  1. o HTML já sai com o valor calculado no build — o rastreador lê o número,
 *     e ninguém vê um buraco no texto enquanto o JavaScript carrega;
 *  2. depois de montar, recalcula no navegador e corrige se o ano virou.
 *
 * O primeiro render no cliente repete o valor do servidor de propósito: é o
 * que evita erro de hidratação. A correção só acontece no `useEffect`.
 */
export default function IdadeFarmacia({ comUnidade = true }: Props) {
  const noBuild = comUnidade
    ? idadeFarmaciaPorExtenso()
    : String(calcularIdadeFarmacia());

  const [valor, setValor] = useState(noBuild);

  useEffect(() => {
    const agora = comUnidade
      ? idadeFarmaciaPorExtenso()
      : String(calcularIdadeFarmacia());
    if (agora !== noBuild) setValor(agora);
  }, [comUnidade, noBuild]);

  return <>{valor}</>;
}
