import { conexaoBancoDados as db } from "../dados/banco.js";
import { emailConfigurado, enviarEmail } from "./email.js";

const ultimosEnvios = new Map();
const enviando = new Set();
const intervalo = 5 * 60 * 1000;

export async function obterNotificacoes(id) {
  const [[usuario]] = await db.execute("SELECT n.email_destino AS email, COALESCE(n.ativo,0) AS ativo FROM usuario u LEFT JOIN notificacao_email n ON n.id_usuario=u.id_usuario WHERE u.id_usuario=?", [id]);
  if (!usuario) throw Object.assign(new Error("Usuário não encontrado."), { status: 404 });
  return { email: usuario.email || "", ativo: Boolean(usuario.ativo && usuario.email), configurado: emailConfigurado() };
}

export async function salvarNotificacoes(id, ativo, email) {
  if (typeof ativo !== "boolean" || (email != null && typeof email !== "string")) throw Object.assign(new Error("Escolha uma preferência válida."), { status: 400 });
  const destino = (email || "").trim();
  if (destino && (destino.length > 254 || !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(destino))) throw Object.assign(new Error("Informe um e-mail de destino válido."), { status: 400 });
  if (ativo && !destino) throw Object.assign(new Error("Informe o e-mail que receberá os avisos."), { status: 400 });
  if (ativo && !emailConfigurado()) throw Object.assign(new Error("Configure o Gmail da recuperação de senha primeiro."), { status: 400 });
  await db.execute("INSERT INTO notificacao_email(id_usuario,ativo,email_destino) VALUES(?,?,?) ON DUPLICATE KEY UPDATE ativo=VALUES(ativo),email_destino=VALUES(email_destino)", [id, ativo, destino || null]);
  return obterNotificacoes(id);
}

export async function avisarFalhaCritica(id, valor, limite) {
  const agora = Date.now();
  if (!emailConfigurado() || enviando.has(id) || agora - (ultimosEnvios.get(id) ?? -intervalo) < intervalo) return;
  for (const [sensor, horario] of ultimosEnvios) if (agora - horario >= intervalo) ultimosEnvios.delete(sensor);
  enviando.add(id);
  ultimosEnvios.set(id, agora);
  try {
    const [[sensor]] = await db.execute("SELECT nome_sensor,tipo_sensor FROM sensor WHERE id_sensor=?", [id]);
    const [usuarios] = await db.execute("SELECT DISTINCT email_destino AS email FROM notificacao_email WHERE ativo=TRUE AND email_destino IS NOT NULL AND email_destino<>''");
    const nome = sensor?.nome_sensor || `Sensor ${id}`;
    const texto = `Falha crítica detectada pelo PulseMine.\nSensor: ${nome} (ID ${id})\nTipo: ${sensor?.tipo_sensor || "Não informado"}\nVibração: ${valor.toFixed(2)} g\nLimite crítico: ${limite.toFixed(2)} g\nAcesse o painel para verificar a situação.`;
    for (const usuario of usuarios) {
      try { await enviarEmail(usuario.email, "PulseMine - Alerta crítico", texto); }
      catch (erro) { console.error("Falha ao enviar alerta por e-mail:", erro.code || erro.message); }
    }
  } catch (erro) { console.error("Falha nas notificações:", erro.code || erro.message); }
  finally { enviando.delete(id); }
}
