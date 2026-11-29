import { obterConfiguracao } from "./configuracao.js";
import { salvarLeitura } from "./leituras.js";

let porta, intervalo, tentando = false, encerrando = false;
let ultima = null, ultimaHora = 0, conectado = false;
let salvando = false, ultimaGravacao = 0, numero = 0;
const tempoOffline = 3000; // Arduino transmite a cada 100 ms.

export function statusArduino(agora = Date.now()) {
  const online = conectado && ultima !== null && agora - ultimaHora < tempoOffline;
  return { online, valor: online ? ultima : null, ultimaHora: ultimaHora || null };
}

export function interpretarLinha(linha) {
  try {
    const d = JSON.parse(linha);
    if (![d.x,d.y,d.z].every(v => typeof v === "number" && Number.isFinite(v))) return null;
    return Number(Math.abs(Math.sqrt(d.x*d.x + d.y*d.y + d.z*d.z) - 1).toFixed(4));
  } catch { return null; }
}

export async function receberLinha(linha, gravar = salvarLeitura, agora = Date.now()) {
  const valor = interpretarLinha(linha);
  if (valor === null || !conectado) return;
  ultima = Number(valor.toFixed(2));
  ultimaHora = agora;
  // Uma gravação por segundo é suficiente para o gráfico de 3 minutos.
  if (salvando || agora - ultimaGravacao < 1000) return;
  salvando = true;
  ultimaGravacao = agora;
  try {
    await gravar({ dispositivo: "Arduino ADXL345", numero_leitura: ++numero, valor_vibracao: valor, id_sensor_fk: obterConfiguracao().id_sensor_fk });
  } catch (erro) {
    console.error("Erro ao salvar leitura:", erro.message);
  } finally { salvando = false; }
}

export function limparLeituraAtual() {
  ultima = null;
  ultimaHora = 0;
  ultimaGravacao = 0;
}

export function definirConexao(estado) {
  conectado = estado;
  ultima = null;
  ultimaHora = 0;
}

export async function iniciarSerial() {
  const caminho = process.env.PORTA_SERIAL;
  if (!caminho) return console.log("Arduino offline: configure PORTA_SERIAL em backend/.env.");
  try {
    const { SerialPort } = await import("serialport");
    const { ReadlineParser } = await import("@serialport/parser-readline");
    porta = new SerialPort({ path: caminho, baudRate: Number(process.env.VELOCIDADE_SERIAL || 9600), autoOpen: false });
    const parser = porta.pipe(new ReadlineParser({ delimiter: "\n" }));
    parser.on("data", linha => receberLinha(linha));
    porta.on("open", () => { definirConexao(true); console.log("Serial conectada:", caminho); });
    porta.on("close", () => { definirConexao(false); console.log("Arduino desconectado."); });
    porta.on("error", erro => { definirConexao(false); console.error("Serial:", erro.message); if (porta.isOpen) porta.close(() => {}); });
    function conectar() {
      if (encerrando || tentando || porta.isOpen) return;
      tentando = true;
      porta.open(erro => { tentando = false; if (erro) console.log("Aguardando Arduino em", caminho); });
    }
    conectar();
    intervalo = setInterval(conectar, 3000);
  } catch (erro) { console.error("Serial indisponível:", erro.message); }
}

export function pararSerial() {
  encerrando = true;
  clearInterval(intervalo);
  definirConexao(false);
  if (porta?.isOpen) porta.close(() => {});
}
