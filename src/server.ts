import { createApp } from "./app.js";
import { ClaudeContractAI } from "./lib/ai.js";

const port = Number(process.env.PORT ?? 3000);

createApp(new ClaudeContractAI()).listen(port, () => {
  console.log(`Gerador de contratos em http://localhost:${port}`);
});
