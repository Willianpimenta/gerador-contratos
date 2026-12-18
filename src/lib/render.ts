import type { ContractTemplate, TemplateField } from "../templates/index.js";
import { formatDate, formatDocument, formatMoney, integerToWords, parseMoney } from "./format.js";

export interface FieldError {
  field: string;
  message: string;
}

export type RenderResult =
  | { ok: true; html: string; text: string }
  | { ok: false; errors: FieldError[] };

const ORDINALS = ["", "PRIMEIRA", "SEGUNDA", "TERCEIRA", "QUARTA", "QUINTA", "SEXTA", "SÉTIMA", "OITAVA", "NONA", "DÉCIMA"];

const ordinal = (n: number) => (n < ORDINALS.length ? ORDINALS[n] : `${n}ª`);

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Converte o valor bruto de um campo no texto que vai no contrato, ou retorna o erro. */
function formatField(field: TemplateField, raw: unknown): { value?: string; error?: string } {
  const str = raw === undefined || raw === null ? "" : String(raw).trim();
  if (!str) return field.required ? { error: "Campo obrigatório" } : { value: "" };

  switch (field.type) {
    case "document": {
      const doc = formatDocument(str);
      return doc ? { value: doc } : { error: "CPF ou CNPJ inválido" };
    }
    case "money": {
      const n = parseMoney(typeof raw === "number" ? raw : str);
      return n === null ? { error: "Valor inválido" } : { value: formatMoney(n) };
    }
    case "date": {
      const d = formatDate(str);
      return d ? { value: d } : { error: "Data inválida (use AAAA-MM-DD)" };
    }
    case "integer": {
      if (!/^\d+$/.test(str) || Number(str) <= 0) return { error: "Informe um número inteiro positivo" };
      if (field.key === "dia_vencimento" && Number(str) > 31) return { error: "Dia deve ser entre 1 e 31" };
      return { value: `${Number(str)} (${integerToWords(Number(str))})` };
    }
    default:
      return { value: str.replace(/\s+/g, " ") };
  }
}

export function renderContract(template: ContractTemplate, input: Record<string, unknown>): RenderResult {
  const values: Record<string, string> = {};
  const errors: FieldError[] = [];

  for (const field of template.fields) {
    const raw = input[field.key] ?? field.default;
    const { value, error } = formatField(field, raw);
    if (error) errors.push({ field: field.key, message: `${field.label}: ${error}` });
    else values[field.key] = value!;
  }

  // Regra de negócio específica: sinal não pode passar do valor total.
  if (template.id === "promessa-compra-venda" && !errors.length) {
    const total = parseMoney(input.valor_total as string);
    const sinal = parseMoney(input.sinal as string);
    if (total !== null && sinal !== null && sinal > total) {
      errors.push({ field: "sinal", message: "Sinal (entrada): não pode ser maior que o valor total" });
    }
  }

  if (errors.length) return { ok: false, errors };

  const fill = (text: string, html: boolean) =>
    text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
      const v = values[key] ?? "";
      return html ? `<strong>${escapeHtml(v)}</strong>` : v;
    });

  const clausesText = template.clauses.map(
    (c, i) => `CLÁUSULA ${ordinal(i + 1)} – ${c.title.toUpperCase()}\n${fill(c.text, false)}`,
  );
  const signaturesText = template.signatures.map(
    (s) => `\n\n______________________________\n${values[s.nameField]}\n${s.label}`,
  );
  const text = [
    template.title,
    fill(template.preamble, false),
    ...clausesText,
    `${values.cidade_foro}, ${values.data_assinatura}.`,
    signaturesText.join(""),
    "\n\n______________________________\nTestemunha 1\n\n______________________________\nTestemunha 2",
  ].join("\n\n");

  const html = `
<article class="contract">
  <h1>${escapeHtml(template.title)}</h1>
  <p>${fill(escapeHtml(template.preamble), true)}</p>
  ${template.clauses
    .map(
      (c, i) => `<section>
    <h2>CLÁUSULA ${ordinal(i + 1)} – ${escapeHtml(c.title.toUpperCase())}</h2>
    <p>${fill(escapeHtml(c.text), true)}</p>
  </section>`,
    )
    .join("\n  ")}
  <p class="place-date">${escapeHtml(values.cidade_foro)}, ${escapeHtml(values.data_assinatura)}.</p>
  <div class="signatures">
    ${template.signatures
      .map(
        (s) => `<div class="signature"><span class="line"></span>${escapeHtml(values[s.nameField])}<small>${escapeHtml(s.label)}</small></div>`,
      )
      .join("\n    ")}
    <div class="signature"><span class="line"></span>Testemunha 1<small>Nome e CPF</small></div>
    <div class="signature"><span class="line"></span>Testemunha 2<small>Nome e CPF</small></div>
  </div>
</article>`.trim();

  return { ok: true, html, text };
}
