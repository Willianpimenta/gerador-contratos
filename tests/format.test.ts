import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDocument,
  integerToWords,
  isValidCnpj,
  isValidCpf,
  moneyToWords,
  parseMoney,
} from "../src/lib/format.js";

describe("valor por extenso", () => {
  it.each([
    [1, "um"],
    [16, "dezesseis"],
    [21, "vinte e um"],
    [100, "cem"],
    [101, "cento e um"],
    [1000, "mil"],
    [2500, "dois mil e quinhentos"],
    [2550, "dois mil quinhentos e cinquenta"],
    [1005, "mil e cinco"],
    [850000, "oitocentos e cinquenta mil"],
    [1250000, "um milhão duzentos e cinquenta mil"],
    [2000000, "dois milhões"],
  ])("%i -> %s", (n, expected) => {
    expect(integerToWords(n)).toBe(expected);
  });

  it.each([
    [2500, "dois mil e quinhentos reais"],
    [1.5, "um real e cinquenta centavos"],
    [0.01, "um centavo"],
    [1000000, "um milhão de reais"],
    [2550.75, "dois mil quinhentos e cinquenta reais e setenta e cinco centavos"],
  ])("R$ %d -> %s", (n, expected) => {
    expect(moneyToWords(n)).toBe(expected);
  });
});

describe("parseMoney", () => {
  it.each([
    [2500, 2500],
    ["2500.50", 2500.5],
    ["2.500,50", 2500.5],
    ["R$ 1.250.000,00", 1250000],
    ["abc", null],
    ["-10", null],
    [0, null],
  ])("%s -> %s", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });
});

describe("datas", () => {
  it("formata por extenso", () => {
    expect(formatDate("2026-12-18")).toBe("18 de dezembro de 2026");
    expect(formatDate("2027-03-01")).toBe("1º de março de 2027");
  });
  it("rejeita datas inexistentes", () => {
    expect(formatDate("2026-02-30")).toBeNull();
    expect(formatDate("18/12/2026")).toBeNull();
  });
});

describe("CPF e CNPJ", () => {
  it("valida CPF", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("529.982.247-26")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
  });

  it("valida CNPJ numérico e alfanumérico", () => {
    expect(isValidCnpj("11.222.333/0001-81")).toBe(true);
    expect(isValidCnpj("11.222.333/0001-82")).toBe(false);
    expect(isValidCnpj("12.ABC.345/01DE-35")).toBe(true); // exemplo oficial da Receita
  });

  it("formata documento ou retorna null", () => {
    expect(formatDocument("52998224725")).toBe("CPF 529.982.247-25");
    expect(formatDocument("11222333000181")).toBe("CNPJ 11.222.333/0001-81");
    expect(formatDocument("123")).toBeNull();
  });
});
