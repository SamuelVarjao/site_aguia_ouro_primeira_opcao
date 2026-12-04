import { describe, expect, it } from "vitest";
import {
  calcularIdadeFarmacia,
  idadeFarmaciaPorExtenso,
  DATA_FUNDACAO,
} from "./idadeFarmacia";

/**
 * As datas são montadas em UTC-03:00 (horário de São Paulo, sem horário de
 * verão desde 2019) para que o dia testado seja mesmo o dia lá — é esse
 * detalhe que a função existe para acertar.
 */
function emSaoPaulo(iso: string): Date {
  return new Date(`${iso}T12:00:00-03:00`);
}

describe("calcularIdadeFarmacia", () => {
  it("véspera do aniversário ainda conta o ano anterior", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("2026-02-01"))).toBe(37);
  });

  it("no dia 2 de fevereiro a farmácia faz mais um ano", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("2026-02-02"))).toBe(38);
  });

  it("o resto do ano mantém a mesma idade", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("2026-12-31"))).toBe(38);
  });

  it("vira de novo no aniversário seguinte", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("2027-02-02"))).toBe(39);
  });

  it("janeiro ainda é a idade do ano anterior", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("2027-01-31"))).toBe(38);
  });

  it("o primeiro aniversário dá 1", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("1989-02-02"))).toBe(1);
  });

  it("no dia da fundação a idade é zero", () => {
    expect(calcularIdadeFarmacia(emSaoPaulo("1988-02-02"))).toBe(0);
  });

  it("usa o fuso de São Paulo, não o do visitante", () => {
    // 2 de fevereiro de 2026, 01:00 em Tóquio (UTC+9) ainda é 1º de fevereiro,
    // 13:00, em São Paulo — então a farmácia ainda tem 37 anos.
    expect(calcularIdadeFarmacia(new Date("2026-02-02T01:00:00+09:00"))).toBe(
      37,
    );
    // E 1º de fevereiro, 23:00 em Los Angeles (UTC-8) já é dia 2 em São Paulo.
    expect(calcularIdadeFarmacia(new Date("2026-02-01T23:00:00-08:00"))).toBe(
      38,
    );
  });
});

describe("idadeFarmaciaPorExtenso", () => {
  it("usa singular no primeiro ano", () => {
    expect(idadeFarmaciaPorExtenso(emSaoPaulo("1989-06-01"))).toBe("1 ano");
  });

  it("usa plural no resto", () => {
    expect(idadeFarmaciaPorExtenso(emSaoPaulo("2026-06-01"))).toBe("38 anos");
  });

  it("plural também no ano zero", () => {
    expect(idadeFarmaciaPorExtenso(emSaoPaulo("1988-06-01"))).toBe("0 anos");
  });
});

describe("DATA_FUNDACAO", () => {
  it("é 2 de fevereiro de 1988", () => {
    expect(DATA_FUNDACAO).toEqual({ ano: 1988, mes: 2, dia: 2 });
  });
});
