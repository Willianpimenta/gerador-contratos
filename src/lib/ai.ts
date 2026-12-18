import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { ContractTemplate } from "../templates/index.js";

export interface ReviewPoint {
  gravidade: "alta" | "media" | "baixa";
  trecho: string;
  observacao: string;
}

export interface ContractReview {
  resumo: string;
  pontos: ReviewPoint[];
}

/** Interface da IA. Nos testes usamos uma implementação falsa, sem chamar a API. */
export interface ContractAI {
  extractFields(template: ContractTemplate, description: string): Promise<Record<string, string | null>>;
  review(contractText: string): Promise<ContractReview>;
}

export class AIUnavailableError extends Error {}

const MODEL = "claude-opus-5-5";

const reviewSchema = z.object({
  resumo: z.string().describe("Resumo do contrato em 2 ou 3 frases"),
  pontos: z.array(
    z.object({
      gravidade: z.enum(["alta", "media", "baixa"]),
      trecho: z.string().describe("Cláusula ou trecho a que o ponto se refere"),
      observacao: z.string().describe("O que pode ser um problema e como melhorar"),
    }),
  ),
});

export class ClaudeContractAI implements ContractAI {
  private client: Anthropic | null = null;

  /** Cria o cliente só na primeira chamada: sem credencial, o resto do app funciona normalmente. */
  private getClient(): Anthropic {
    if (!this.client) {
      try {
        this.client = new Anthropic();
      } catch (err) {
        throw new AIUnavailableError(
          `IA não configurada: defina ANTHROPIC_API_KEY (${(err as Error).message})`,
        );
      }
    }
    return this.client;
  }

  private async parse<T>(params: {
    schema: z.ZodType<T>;
    system: string;
    content: string;
    effort: "low" | "medium";
  }): Promise<T> {
    try {
      const response = await this.getClient().beta.messages.parse({
        model: MODEL,
        max_tokens: 16000,
        // Se o modelo principal recusar o pedido, a API tenta de novo num modelo alternativo.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: params.effort, format: betaZodOutputFormat(params.schema) },
        system: params.system,
        messages: [{ role: "user", content: params.content }],
      });
      if (response.stop_reason === "refusal") {
        throw new Error("A IA recusou o pedido.");
      }
      if (!response.parsed_output) {
        throw new Error("A IA não retornou uma resposta no formato esperado.");
      }
      return response.parsed_output;
    } catch (err) {
      if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
        throw new AIUnavailableError("IA não configurada: credencial da Anthropic inválida.");
      }
      if (err instanceof Anthropic.RateLimitError) {
        throw new AIUnavailableError("Limite de uso da IA atingido. Tente de novo em instantes.");
      }
      if (err instanceof Anthropic.APIConnectionError) {
        throw new AIUnavailableError("Não foi possível conectar à IA.");
      }
      if (err instanceof Error && /authentication|api key|apiKey/i.test(err.message)) {
        throw new AIUnavailableError("IA não configurada: defina ANTHROPIC_API_KEY.");
      }
      throw err;
    }
  }

  async extractFields(template: ContractTemplate, description: string) {
    const shape: Record<string, z.ZodType<string | null>> = {};
    for (const f of template.fields) {
      const format =
        f.type === "money"
          ? "número com ponto decimal, ex.: 2500.00"
          : f.type === "date"
            ? "data no formato AAAA-MM-DD"
            : f.type === "integer"
              ? "número inteiro"
              : f.type === "document"
                ? "CPF ou CNPJ, só como aparece no texto"
                : "texto";
      shape[f.key] = z
        .string()
        .nullable()
        .describe(`${f.label} (${format})${f.hint ? ` – ${f.hint}` : ""}`);
    }

    return this.parse({
      schema: z.object(shape),
      effort: "low",
      system:
        "Você extrai dados de descrições informais para preencher um modelo de contrato brasileiro. " +
        "Preencha apenas com informações que estão explícitas no texto; use null quando o dado não aparece. " +
        "Nunca invente nomes, documentos, endereços ou valores. " +
        `Hoje é ${new Date().toISOString().slice(0, 10)}; use essa data para resolver datas relativas como "dia 10 do mês que vem".`,
      content: `Modelo: ${template.name}\n\nDescrição do usuário:\n<descricao>\n${description}\n</descricao>`,
    }) as Promise<Record<string, string | null>>;
  }

  async review(contractText: string) {
    return this.parse({
      schema: reviewSchema,
      effort: "medium",
      system:
        "Você revisa contratos brasileiros gerados a partir de modelos, como um assistente para quem vai " +
        "levá-los a um advogado. Aponte ambiguidades, cláusulas faltando para o caso, valores ou datas " +
        "incoerentes e riscos para cada parte. Seja objetivo e escreva em português. Não afirme que o " +
        "contrato está juridicamente válido: isso cabe a um advogado.",
      content: `<contrato>\n${contractText}\n</contrato>`,
    });
  }
}
