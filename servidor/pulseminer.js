import express from "express";
import { localizarArquivo } from "./rotas/arquivos.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./configuracoes/ambiente.js";
import { conexaoBancoDados } from "./dados/banco.js";
import { iniciarSerial, pararSerial } from "./integracao/serial.js";
import apiRoutes from "./rotas/rotas.js";
import { carregarConfiguracao, obterConfiguracao, desvincularSensor } from "./servicos/configuracao.js";
import { atualizarBanco } from "./dados/atualizacoes.js";
await atualizarBanco();
await carregarConfiguracao();
const idVinculado = obterConfiguracao().id_sensor_fk;
if (idVinculado) {
  const [ativos] = await conexaoBancoDados.execute("SELECT id_sensor FROM sensor WHERE id_sensor=? AND situaçao=TRUE AND excluido=FALSE", [idVinculado]);
  if (!ativos.length) await desvincularSensor(idVinculado);
}
const app = express();
const PORT = Number(process.env.PORT || 3000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendPath = path.resolve(__dirname, "../front");
app.disable("x-powered-by");
 
app.use((req, res, next) => {
  const permitidos = (process.env.CORS_ORIGIN || "http://localhost:5500,http://127.0.0.1:5500").split(",").map(v => v.trim());
  if (permitidos.includes(req.headers.origin)) {
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiRoutes);
app.get(["/", "/index.html"], (_req, res) =>
  res.redirect("/src/pages/inicio/inicio.html")
);
app.use((req, _res, next) => {
  req.url = localizarArquivo(req.url);
  next();
});
app.use(express.static(frontendPath));
app.use((err, _req, res, _next) => {
  console.error("Erro não tratado:", err);
  res.status(err.status === 400 ? 400 : 500).json({ success: false, message: err.status === 400 ? "JSON inválido." : "Erro interno do servidor." });
});
const server = app.listen(PORT, () => {
  console.log(`PulseMine API e frontend em http://localhost:${PORT}`);
  iniciarSerial();
});
async function encerrar() {
  pararSerial();
  server.close();
  await conexaoBancoDados.end();
  process.exit(0);
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
