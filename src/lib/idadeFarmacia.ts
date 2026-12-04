/**
 * Idade da farmácia, em anos completos.
 *
 * O texto do site dizia "38 anos" escrito à mão: toda virada de 2 de fevereiro
 * ele passava a mentir até alguém lembrar de editar. Aqui o número sai sempre
 * da data de fundação.
 */

/** 2 de fevereiro de 1988. `mes` é 1–12, como a pessoa escreveria. */
export const DATA_FUNDACAO = { ano: 1988, mes: 2, dia: 2 } as const;

/** Fuso da farmácia. Sem ele, a virada do dia erra para quem está fora do Brasil. */
export const FUSO_FARMACIA = "America/Sao_Paulo";

const formatador = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO_FARMACIA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Ano/mês/dia de uma data **no fuso de São Paulo**, não no fuso de quem acessa. */
export function dataEmSaoPaulo(quando: Date = new Date()): {
  ano: number;
  mes: number;
  dia: number;
} {
  // "en-CA" devolve YYYY-MM-DD, que é o formato mais simples de fatiar.
  const [ano, mes, dia] = formatador.format(quando).split("-").map(Number);
  return { ano, mes, dia };
}

/**
 * Anos completos desde a fundação. Subtrai 1 enquanto o aniversário do ano
 * corrente ainda não chegou.
 */
export function calcularIdadeFarmacia(hoje: Date = new Date()): number {
  const { ano, mes, dia } = dataEmSaoPaulo(hoje);

  let idade = ano - DATA_FUNDACAO.ano;
  const aindaNaoFezAniversario =
    mes < DATA_FUNDACAO.mes ||
    (mes === DATA_FUNDACAO.mes && dia < DATA_FUNDACAO.dia);

  if (aindaNaoFezAniversario) idade -= 1;

  return idade;
}

/** "38 anos" / "1 ano" — com a concordância certa. */
export function idadeFarmaciaPorExtenso(hoje: Date = new Date()): string {
  const idade = calcularIdadeFarmacia(hoje);
  return `${idade} ${idade === 1 ? "ano" : "anos"}`;
}
