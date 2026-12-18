import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { AIUnavailableError, type ContractAI } from "./lib/ai.js";
import { renderContract } from "./lib/render.js";
import { getTemplate, TEMPLATES } from "./templates/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "..", "public");

const extractBody = z.object({
  templateId: z.string(),
  description: z.string().trim().min(10, "Descreva o contrato com mais detalhes").max(8000),
});
const reviewBody = z.object({ text: z.string().trim().min(50).max(60000) });

export function createApp(ai: ContractAI) {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: "200kb" }));
  app.use(express.static(publicDir));

  app.get("/api/templates", (_req, res) => {
    res.json(TEMPLATES.map(({ id, name, description, fields }) => ({ id, name, description, fields })));
  });

  app.post("/api/contracts", (req, res) => {
    const template = getTemplate(String(req.body?.templateId ?? ""));
    if (!template) {
      res.status(404).json({ error: "Modelo não encontrado" });
      return;
    }
    const result = renderContract(template, req.body?.fields ?? {});
    if (!result.ok) {
      res.status(422).json({ error: "Dados inválidos", details: result.errors });
      return;
    }
    res.json({ html: result.html, text: result.text });
  });

  app.post("/api/ai/extract", async (req, res, next) => {
    try {
      const body = extractBody.parse(req.body);
      const template = getTemplate(body.templateId);
      if (!template) {
        res.status(404).json({ error: "Modelo não encontrado" });
        return;
      }
      const fields = await ai.extractFields(template, body.description);
      // Garante que só voltam chaves do modelo, e lista o que faltou.
      const known = Object.fromEntries(template.fields.map((f) => [f.key, fields[f.key] ?? null]));
      const missing = template.fields
        .filter((f) => f.required && !known[f.key] && !f.default)
        .map((f) => f.label);
      res.json({ fields: known, missing });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/ai/review", async (req, res, next) => {
    try {
      const { text } = reviewBody.parse(req.body);
      res.json(await ai.review(text));
    } catch (err) {
      next(err);
    }
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.issues.map((i) => i.message).join("; ") });
      return;
    }
    if (err instanceof AIUnavailableError) {
      res.status(503).json({ error: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Erro interno" });
  };
  app.use(errorHandler);

  return app;
}
