/** Formatação e validação de dados brasileiros usados nos contratos. */

const UNITS = [
  "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez",
  "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove",
];
const TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const HUNDREDS = [
  "", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos",
  "seiscentos", "setecentos", "oitocentos", "novecentos",
];
const SCALES: [string, string][] = [
  ["", ""],
  ["mil", "mil"],
  ["milhão", "milhões"],
  ["bilhão", "bilhões"],
];

function below1000(n: number): string {
  if (n === 100) return "cem";
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (r) {
    if (r < 20) parts.push(UNITS[r]);
    else {
      const t = Math.floor(r / 10);
      const u = r % 10;
      parts.push(u ? `${TENS[t]} e ${UNITS[u]}` : TENS[t]);
    }
  }
  return parts.join(" e ");
}

/** Número inteiro por extenso: 2550 -> "dois mil quinhentos e cinquenta". */
export function integerToWords(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value >= 1e12) {
    throw new RangeError("Valor fora do intervalo suportado");
  }
  if (value === 0) return "zero";

  const groups: number[] = [];
  for (let n = value; n > 0; n = Math.floor(n / 1000)) groups.push(n % 1000);

  const words: { text: string; value: number }[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    let text: string;
    if (i === 0) text = below1000(g);
    else if (i === 1) text = g === 1 ? "mil" : `${below1000(g)} mil`;
    else text = `${below1000(g)} ${g === 1 ? SCALES[i][0] : SCALES[i][1]}`;
    words.push({ text, value: g });
  }

  // Regra do português: usa "e" antes do último grupo quando ele é < 100 ou centena redonda.
  return words
    .map((w, idx) => {
      if (idx === 0) return w.text;
      const sep = w.value < 100 || w.value % 100 === 0 ? " e " : " ";
      return sep + w.text;
    })
    .join("");
}

/** 2500.5 -> "dois mil e quinhentos reais e cinquenta centavos". */
export function moneyToWords(value: number): string {
  const cents = Math.round(value * 100);
  const reais = Math.floor(cents / 100);
  const centavos = cents % 100;
  const parts: string[] = [];
  if (reais > 0) {
    const exactMillions = reais >= 1e6 && reais % 1e6 === 0;
    const unit = reais === 1 ? "real" : exactMillions ? "de reais" : "reais";
    parts.push(`${integerToWords(reais)} ${unit}`);
  }
  if (centavos > 0) {
    parts.push(`${integerToWords(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`);
  }
  return parts.length ? parts.join(" e ") : "zero reais";
}

export function formatMoney(value: number): string {
  const formatted = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
  return `${formatted.replace(/\u00a0/g, " ")} (${moneyToWords(value)})`;
}

/** Aceita 2500, "2500.50", "2.500,50", "R$ 2.500,50". Retorna null se inválido. */
export function parseMoney(input: unknown): number | null {
  if (typeof input === "number") return Number.isFinite(input) && input > 0 ? input : null;
  if (typeof input !== "string") return null;
  let s = input.replace(/R\$|\s/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-12-18" -> "18 de dezembro de 2026". Retorna null se a data não existe. */
export function formatDate(iso: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return `${day === 1 ? "1º" : day} de ${MONTHS[month - 1]} de ${year}`;
}

function checkDigits(base: string, weights: number[]): number {
  // Funciona para CPF, CNPJ numérico e o novo CNPJ alfanumérico (valor = código ASCII - 48).
  const sum = [...base].reduce((acc, ch, i) => acc + (ch.charCodeAt(0) - 48) * weights[i], 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

export function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const d1 = checkDigits(cpf.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = checkDigits(cpf.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return cpf.endsWith(`${d1}${d2}`);
}

export function isValidCnpj(value: string): boolean {
  const cnpj = value.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = checkDigits(cnpj.slice(0, 12), w1);
  const d2 = checkDigits(cnpj.slice(0, 13), [6, ...w1]);
  return cnpj.endsWith(`${d1}${d2}`);
}

/** Valida e formata CPF ou CNPJ. Retorna null se inválido. */
export function formatDocument(value: string): string | null {
  const clean = value.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (clean.length === 11 && isValidCpf(clean)) {
    return `CPF ${clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")}`;
  }
  if (clean.length === 14 && isValidCnpj(clean)) {
    return `CNPJ ${clean.replace(/(\w{2})(\w{3})(\w{3})(\w{4})(\d{2})/, "$1.$2.$3/$4-$5")}`;
  }
  return null;
}
