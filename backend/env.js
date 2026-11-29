// Node.js 22 lê o arquivo .env sem instalar outra biblioteca.
import { existsSync } from "node:fs";
const arquivo = new URL("./.env", import.meta.url);
if (existsSync(arquivo)) process.loadEnvFile(arquivo);
