# 📄 Gerador de Contratos com IA

Aplicação web full stack que gera contratos a partir de modelos, **valida os dados** (CPF/CNPJ, datas, valores) e usa **IA (Claude, da Anthropic)** para preencher os campos a partir de uma descrição em texto livre e revisar o contrato final.

![CI](https://github.com/Willianpimenta/gerador-contratos/actions/workflows/ci.yml/badge.svg)

> Versão pública e genérica de um sistema que desenvolvi para uma imobiliária. Não contém nenhum dado real de clientes.

## Fluxo

1. **Escolha o modelo**: locação residencial, prestação de serviços ou promessa de compra e venda de imóvel.
2. **Descreva o negócio em português comum**:
   > "Aluguel do apto 302 da Rua das Flores, 100, Meireles. Locadora Maria da Silva, CPF 529.982.247-25. R$ 2.500 por mês, vencimento dia 10, começa em 1º de janeiro..."
3. **A IA preenche o formulário** e avisa quais dados obrigatórios faltaram. Ela não inventa nada: o que não está no texto fica em branco.
4. **Gere o contrato**: o sistema valida e formata tudo:
   - `2.500,00` → **R$ 2.500,00 (dois mil e quinhentos reais)**
   - `2027-01-01` → **1º de janeiro de 2027**
   - `52998224725` → **CPF 529.982.247-25** (com validação dos dígitos)
   - `30` → **30 (trinta)** meses
5. **Revise com IA**: aponta ambiguidades, cláusulas faltando e riscos, por nível de gravidade.
6. **Imprima ou salve em PDF** direto do navegador, num layout de documento.

## Destaques técnicos

- **Node.js + TypeScript + Express 5**, frontend em HTML/CSS/JS puro (sem build).
- **IA com saída estruturada**: as respostas do Claude são validadas por **schemas Zod** (`messages.parse` + `betaZodOutputFormat`). O schema de extração é **montado dinamicamente** a partir dos campos de cada modelo.
- A IA fica atrás de uma **interface (`ContractAI`)**. Nos testes ela é substituída por uma implementação falsa, então os testes não chamam a API nem gastam créditos.
- **Funciona sem IA**: sem chave configurada, o preenchimento manual e a geração continuam funcionando, e as rotas de IA respondem `503` com uma mensagem clara.
- **Fallback automático** no servidor da Anthropic se o modelo principal recusar uma requisição.
- **Valor por extenso** implementado do zero (até bilhões, com a regra do "e" do português).
- Validação de **CPF**, **CNPJ numérico** e do **novo CNPJ alfanumérico** (2026).
- Regras de negócio: sinal não pode passar do valor total, o dia de vencimento vai de 1 a 31, datas inexistentes (30/02) são rejeitadas.
- **Segurança**: os dados do usuário são escapados no HTML (sem XSS), com `helmet` e limite de tamanho no corpo das requisições.
- **37 testes** (Vitest + Supertest) e CI no GitHub Actions.

## Estrutura

```
src/
├── app.ts               # rotas da API
├── server.ts            # entrypoint
├── templates/index.ts   # modelos de contrato (campos + cláusulas)
└── lib/
    ├── format.ts        # extenso, moeda, datas, CPF/CNPJ
    ├── render.ts        # validação + geração do HTML e do texto
    └── ai.ts            # integração com Claude (extração e revisão)
public/                  # interface web
tests/
```

Para criar um novo modelo, basta adicionar um objeto em `src/templates/index.ts`, com os campos e as cláusulas usando `{{campo}}`. O formulário, a validação e o schema da IA são gerados automaticamente.

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/templates` | Lista os modelos e seus campos |
| POST | `/api/contracts` | `{ templateId, fields }` → `{ html, text }` ou `422` com os erros por campo |
| POST | `/api/ai/extract` | `{ templateId, description }` → `{ fields, missing }` |
| POST | `/api/ai/review` | `{ text }` → `{ resumo, pontos[] }` |

## Como rodar

```bash
npm install
export ANTHROPIC_API_KEY=sk-ant-...   # opcional: só para os recursos de IA
npm run dev
# http://localhost:3000
```

Testes:

```bash
npm test
```

## Aviso

Os modelos são genéricos e servem para agilizar o rascunho. Sempre revise com um advogado antes de assinar.

## Licença

MIT
