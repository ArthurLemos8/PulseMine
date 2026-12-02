 
import { existsSync } from "node:fs";
const arquivo = new URL("../.env", import.meta.url);
if (existsSync(arquivo)) process.loadEnvFile(arquivo);
