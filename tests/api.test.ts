import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AIUnavailableError, type ContractAI } from "../src/lib/ai.js";

const fakeAI: ContractAI = {
  async extractFields(template) {
    // Simula a IA: preenche só alguns campos e devolve uma chave que não existe no modelo.
    return {
      locador_nome: "Maria da Silva",
      valor_aluguel: "2500.00",
      campo_inventado: "não deve aparecer",
      ...(template.id === "x" ? {} : {}),
    };
  },
  async review() {
    return { resumo: "Contrato de locação.", pontos: [{ gravidade: "media", trecho: "Cláusula 3", observacao: "ok" }] };
  },
};

const brokenAI: ContractAI = {
  extractFields: async () => {
    throw new AIUnavailableError("IA não configurada");
  },
  review: async () => {
    throw new AIUnavailableError("IA não configurada");
  },
};

const locacao = {
  locador_nome: "Maria da Silva",
  locador_documento: "529.982.247-25",
  locatario_nome: "João <script>alert(1)</script> Souza",
  locatario_documento: "11.222.333/0001-81",
  imovel_endereco: "Rua das Flores, 100, apto 302, Meireles, Fortaleza/CE",
  valor_aluguel: "2.500,00",
  dia_vencimento: "10",
  data_inicio: "2027-01-01",
  cidade_foro: "Fortaleza/CE",
  data_assinatura: "2026-12-18",
};

describe("API", () => {
  it("lista os modelos", async () => {
    const res = await request(createApp(fakeAI)).get("/api/templates");
    expect(res.status).toBe(200);
    expect(res.body.map((t: { id: string }) => t.id)).toEqual([
      "locacao-residencial",
      "prestacao-servicos",
      "promessa-compra-venda",
    ]);
  });

  it("gera contrato com valores formatados, defaults e HTML escapado", async () => {
    const res = await request(createApp(fakeAI))
      .post("/api/contracts")
      .send({ templateId: "locacao-residencial", fields: locacao });

    expect(res.status).toBe(200);
    expect(res.body.text).toContain("R$ 2.500,00 (dois mil e quinhentos reais)");
    expect(res.body.text).toContain("CPF 529.982.247-25");
    expect(res.body.text).toContain("30 (trinta) meses"); // prazo padrão
    expect(res.body.text).toContain("1º de janeiro de 2027");
    expect(res.body.text).toContain("CLÁUSULA TERCEIRA – DO ALUGUEL");
    expect(res.body.html).not.toContain("<script>");
    expect(res.body.html).toContain("&lt;script&gt;");
  });

  it("aponta campos inválidos", async () => {
    const res = await request(createApp(fakeAI))
      .post("/api/contracts")
      .send({
        templateId: "locacao-residencial",
        fields: { ...locacao, locador_documento: "111.111.111-11", dia_vencimento: "40", data_inicio: "" },
      });
    expect(res.status).toBe(422);
    expect(res.body.details.map((d: { field: string }) => d.field).sort()).toEqual([
      "data_inicio",
      "dia_vencimento",
      "locador_documento",
    ]);
  });

  it("não aceita sinal maior que o valor total", async () => {
    const res = await request(createApp(fakeAI))
      .post("/api/contracts")
      .send({
        templateId: "promessa-compra-venda",
        fields: {
          vendedor_nome: "A",
          vendedor_documento: "52998224725",
          comprador_nome: "B",
          comprador_documento: "11222333000181",
          imovel_endereco: "Rua X, 1",
          imovel_matricula: "12345",
          cartorio: "1º Registro de Imóveis de Fortaleza",
          valor_total: "500000",
          sinal: "600000",
          forma_pagamento_saldo: "financiamento",
          data_posse: "2027-02-01",
          cidade_foro: "Fortaleza/CE",
          data_assinatura: "2026-12-18",
        },
      });
    expect(res.status).toBe(422);
    expect(res.body.details[0].field).toBe("sinal");
  });

  it("extração por IA devolve só campos do modelo e lista os que faltam", async () => {
    const res = await request(createApp(fakeAI))
      .post("/api/ai/extract")
      .send({ templateId: "locacao-residencial", description: "Aluguel para a Maria por 2500 reais" });
    expect(res.status).toBe(200);
    expect(res.body.fields.locador_nome).toBe("Maria da Silva");
    expect(res.body.fields).not.toHaveProperty("campo_inventado");
    expect(res.body.missing).toContain("Locatário (inquilino)");
    expect(res.body.missing).not.toContain("Prazo (meses)"); // tem valor padrão
  });

  it("revisão por IA", async () => {
    const res = await request(createApp(fakeAI))
      .post("/api/ai/review")
      .send({ text: "CONTRATO ".repeat(20) });
    expect(res.status).toBe(200);
    expect(res.body.pontos).toHaveLength(1);
  });

  it("retorna 503 quando a IA não está configurada", async () => {
    const res = await request(createApp(brokenAI))
      .post("/api/ai/extract")
      .send({ templateId: "locacao-residencial", description: "uma descrição qualquer" });
    expect(res.status).toBe(503);
  });

  it("valida o corpo das rotas de IA", async () => {
    const res = await request(createApp(fakeAI)).post("/api/ai/extract").send({ templateId: "x", description: "curta" });
    expect(res.status).toBe(400);
  });
});
