import { obterConfiguracao, validarLimites, salvarLimites, vincularSensor, desvincularSensor } from "../servicos/configuracao.js";
import { obterNotificacoes, salvarNotificacoes } from "../servicos/notificacoes.js";
import { registrarRecuperacao } from "../seguranca/recuperacao.js";
import express from "express";
import { salvarLeitura } from "../servicos/leituras.js";
import { consultarHistorico } from "../dados/historico.js";
import { statusArduino, limparLeituraAtual } from "../integracao/serial.js";
import { conexaoBancoDados as db } from "../dados/banco.js";
import { criarToken, exigirAutenticacao } from "../seguranca/autenticacao.js";
import { gerarHashSenha, compararSenha } from "../seguranca/senha.js";
const router = express.Router();
const erro = (res, status, message) => res.status(status).json({ success: false, message });
const sucesso = (res, data) => res.json({ success: true, data });
const fail = (res, e, msg = "Erro ao acessar o banco de dados.") => {
  console.error(msg, e);
  return erro(res, 500, msg);
};
router.get("/health", async (_q, s) => {
  try {
    await db.query("SELECT 1");
    s.json({ success: true, api: "online", banco: "online", timestamp: new Date().toISOString() });
  } catch (e) {
    console.error(e.message);
    s.status(503).json({ success: false, api: "online", banco: "offline" });
  }
});
router.post("/auth/cadastro", async (q, s) => {
  const { nome, email, senha } = q.body || {};
  if (!nome?.trim() || !email?.trim() || typeof senha !== "string" || senha.length < 8)
    return erro(s, 400, "Informe nome, e-mail e senha com pelo menos 8 caracteres.");
  try {
    const [old] = await db.execute("SELECT id_usuario FROM usuario WHERE email=? LIMIT 1", [email.trim().toLowerCase()]);
    if (old.length)
      return erro(s, 409, "Este e-mail já está cadastrado.");
    const [r] = await db.execute("INSERT INTO usuario(nome,email,senha) VALUES(?,?,?)", [nome.trim(), email.trim().toLowerCase(), await gerarHashSenha(senha)]);
    s.status(201).json({ success: true, message: "Cadastro realizado.", data: { id_usuario: r.insertId } });
  } catch (e) {
    fail(s, e, "Não foi possível cadastrar o usuário.");
  }
});
router.post("/auth/login", async (q, s) => {
  const { email, senha } = q.body || {};
  if (!email?.trim() || typeof senha !== "string" || !senha)
    return erro(s, 400, "Informe e-mail e senha.");
  try {
    const [r] = await db.execute("SELECT id_usuario,nome,email,senha FROM usuario WHERE email=? LIMIT 1", [email.trim().toLowerCase()]);
    const u = r[0];
    if (!u || !(await compararSenha(senha, u.senha)))
      return erro(s, 401, "E-mail ou senha incorretos.");
    if (!u.senha.includes(":"))
      await db.execute("UPDATE usuario SET senha=? WHERE id_usuario=?", [await gerarHashSenha(senha), u.id_usuario]);
    s.json({ success: true, token: criarToken(u), usuario: { id_usuario: u.id_usuario, nome: u.nome, email: u.email } });
  } catch (e) {
    fail(s, e, "Não foi possível realizar o login.");
  }
});
registrarRecuperacao(router);
router.get("/usuarios/me", exigirAutenticacao, async (q, s) => {
  try {
    const [r] = await db.execute("SELECT id_usuario,nome,email FROM usuario WHERE id_usuario=?", [q.usuario.id_usuario]);
    r[0] ? s.json({ success: true, data: { usuario: r[0] } }) : erro(s, 404, "Usuário não encontrado.");
  } catch (e) {
    fail(s, e);
  }
});
router.put("/usuarios/me", exigirAutenticacao, async (q, s) => {
  const { nome, email } = q.body || {};
  if (!nome?.trim() || !email?.trim())
    return erro(s, 400, "Nome e e-mail são obrigatórios.");
  try {
    const [d] = await db.execute("SELECT id_usuario FROM usuario WHERE email=? AND id_usuario<>?", [email.trim().toLowerCase(), q.usuario.id_usuario]);
    if (d.length)
      return erro(s, 409, "E-mail já utilizado.");
    await db.execute("UPDATE usuario SET nome=?,email=? WHERE id_usuario=?", [nome.trim(), email.trim().toLowerCase(), q.usuario.id_usuario]);
    s.json({ success: true, message: "Perfil atualizado." });
  } catch (e) {
    fail(s, e, "Não foi possível atualizar o perfil.");
  }
});
router.patch("/usuarios/me/senha", exigirAutenticacao, async (q, s) => {
  const { senhaAtual, novaSenha } = q.body || {};
  if (!senhaAtual || typeof novaSenha !== "string" || novaSenha.length < 8)
    return erro(s, 400, "Informe a senha atual e uma nova senha com pelo menos 8 caracteres.");
  try {
    const [r] = await db.execute("SELECT senha FROM usuario WHERE id_usuario=?", [q.usuario.id_usuario]);
    if (!r[0] || !(await compararSenha(senhaAtual, r[0].senha)))
      return erro(s, 401, "Senha atual incorreta.");
    await db.execute("UPDATE usuario SET senha=? WHERE id_usuario=?", [await gerarHashSenha(novaSenha), q.usuario.id_usuario]);
    s.json({ success: true, message: "Senha alterada." });
  } catch (e) {
    fail(s, e, "Não foi possível alterar a senha.");
  }
});
router.post("/leituras-sensores", exigirAutenticacao, async (q, s) => {
  try {
    const leitura = await salvarLeitura(q.body || {});
    s.status(201).json({ success: true, message: "Leitura salva.", data: leitura });
  } catch (e) {
    if (e.status) return erro(s, e.status, e.message);
    fail(s, e, "Não foi possível salvar a leitura.");
  }
});
router.get("/arduino/status", exigirAutenticacao, (_q, s) => sucesso(s, { ...statusArduino(), ...obterConfiguracao() }));
router.get("/configuracao", exigirAutenticacao, (_q, s) => sucesso(s, obterConfiguracao()));
router.get("/configuracao/notificacoes", exigirAutenticacao, async (q, s) => {
  try { sucesso(s, await obterNotificacoes(q.usuario.id_usuario)); }
  catch (e) { if (e.status) return erro(s, e.status, e.message); fail(s, e); }
});
router.put("/configuracao/notificacoes", exigirAutenticacao, async (q, s) => {
  try { sucesso(s, await salvarNotificacoes(q.usuario.id_usuario, q.body?.ativo, q.body?.email)); }
  catch (e) { if (e.status) return erro(s, e.status, e.message); fail(s, e); }
});
router.put("/configuracao/limites", exigirAutenticacao, async (q, s) => {
  const { atencao, critico } = q.body || {};
  try { validarLimites(atencao, critico); } catch (e) { return erro(s, 400, e.message); }
  try { await salvarLimites(atencao, critico); sucesso(s, obterConfiguracao()); }
  catch (e) { fail(s, e); }
});
router.put("/arduino/sensor", exigirAutenticacao, async (q, s) => {
  try {
    await vincularSensor(q.body?.id_sensor_fk);
    limparLeituraAtual();
    sucesso(s, obterConfiguracao());
  } catch (e) { if (e.status) return erro(s, e.status, e.message); fail(s, e); }
});
router.get("/leituras-sensores", exigirAutenticacao, async (q, s) => {
  const sensor = q.query.sensor;
  if (sensor !== undefined && (!/^\d+$/.test(String(sensor)) || !Number.isSafeInteger(Number(sensor)) || Number(sensor) < 1 || typeof sensor !== "string"))
    return erro(s, 400, "ID de sensor inválido.");
  try {
    const [r] = await db.execute("SELECT ultimas.*, (SELECT a.tipo_alerta FROM alerta a WHERE a.id_leitura_fk=ultimas.id ORDER BY a.id_alerta DESC LIMIT 1) AS nivel_alerta FROM (SELECT * FROM leituras_sensores" + (sensor ? " WHERE id_sensor_fk=?" : "") + " ORDER BY id DESC LIMIT 500) AS ultimas ORDER BY id ASC", sensor ? [Number(sensor)] : []);
    s.json({ success: true, total: r.length, data: r });
  } catch (e) {
    fail(s, e);
  }
});
router.get("/leituras-sensores/historico", exigirAutenticacao, async (q, s) => {
  try {
    const resultado = await consultarHistorico(q.query);
    s.json({ success: true, ...resultado });
  } catch (e) {
    if (e.status) return erro(s, e.status, e.message);
    fail(s, e);
  }
});
router.get("/leituras-sensores/ultima", exigirAutenticacao, async (_q, s) => {
  try {
    const [r] = await db.execute("SELECT * FROM leituras_sensores ORDER BY id DESC LIMIT 1");
    r[0] ? sucesso(s, r[0]) : erro(s, 404, "Nenhuma leitura encontrada.");
  } catch (e) {
    fail(s, e);
  }
});
router.get("/alertas", exigirAutenticacao, async (_q, s) => {
  try {
    const [r] = await db.execute("SELECT a.*,l.valor_vibracao,l.dispositivo,l.id_sensor_fk,l.data_criacao FROM alerta a LEFT JOIN leituras_sensores l ON l.id=a.id_leitura_fk ORDER BY a.id_alerta DESC LIMIT 200");
    sucesso(s, r);
  } catch (e) {
    fail(s, e);
  }
});
 
function dadosPlanta(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Informe os dados da planta.");
  const campos = ["areaOpera", "setor", "cidade", "estado"];
  const limites = [50, 50, 50, 2];
  const valores = campos.map((campo, i) => {
    const valor = body[campo] ?? "";
    if (typeof valor !== "string" || valor.trim().length > limites[i]) throw new Error("Confira os campos da planta.");
    return valor.trim();
  });
  if (!valores[0]) throw new Error("Informe o nome da planta.");
  valores[3] = valores[3].toUpperCase();
  if (valores[3] && !/^[A-Z]{2}$/.test(valores[3])) throw new Error("Informe a UF com duas letras.");
  return valores.map(v => v || null);
}
router.get("/plantas", exigirAutenticacao, async (_q, s) => {
  try {
    const [r] = await db.execute("SELECT id_planta,areaOpera,setor,cidade,estado FROM plantamineracao ORDER BY id_planta");
    sucesso(s, r);
  } catch (e) { fail(s, e); }
});
router.post("/plantas", exigirAutenticacao, async (q, s) => {
  let dados;
  try { dados = dadosPlanta(q.body); } catch (e) { return erro(s, 400, e.message); }
  try {
    const [r] = await db.execute("INSERT INTO plantamineracao(areaOpera,setor,cidade,estado) VALUES(?,?,?,?)", dados);
    s.status(201).json({ success: true, data: { id_planta: r.insertId } });
  } catch (e) { fail(s, e, "Não foi possível cadastrar a planta."); }
});
router.put("/plantas/:id", exigirAutenticacao, async (q, s) => {
  if (!Number.isInteger(Number(q.params.id)) || Number(q.params.id) <= 0) return erro(s, 400, "ID inválido.");
  let dados;
  try { dados = dadosPlanta(q.body); } catch (e) { return erro(s, 400, e.message); }
  try {
    const [r] = await db.execute("UPDATE plantamineracao SET areaOpera=?,setor=?,cidade=?,estado=? WHERE id_planta=?", [...dados, q.params.id]);
    r.affectedRows ? sucesso(s, { id_planta: Number(q.params.id) }) : erro(s, 404, "Planta não encontrada.");
  } catch (e) { fail(s, e); }
});
router.delete("/plantas/:id", exigirAutenticacao, async (q, s) => {
  if (!Number.isInteger(Number(q.params.id)) || Number(q.params.id) <= 0) return erro(s, 400, "ID inválido.");
   
  let conexao;
  try {
    conexao = await db.getConnection();
    await conexao.beginTransaction();
    const [plantas] = await conexao.execute("SELECT id_planta FROM plantamineracao WHERE id_planta=? FOR UPDATE", [q.params.id]);
    if (!plantas.length) { await conexao.rollback(); return erro(s, 404, "Planta não encontrada."); }
    const [sensores] = await conexao.execute("SELECT id_sensor FROM sensor WHERE id_planta_fk=? LIMIT 1 FOR UPDATE", [q.params.id]);
    const [equipamentos] = await conexao.execute("SELECT id_equipamento FROM equipamento WHERE id_planta_fk=? LIMIT 1 FOR UPDATE", [q.params.id]);
    if (sensores.length || equipamentos.length) {
      await conexao.rollback();
      return erro(s, 409, "A planta possui sensores ou equipamentos. Exclusão bloqueada para preservar os dados.");
    }
    await conexao.execute("DELETE FROM plantamineracao WHERE id_planta=?", [q.params.id]);
    await conexao.commit();
    sucesso(s, null);
  } catch (e) {
    if (conexao) await conexao.rollback().catch(() => {});
    fail(s, e, "Não foi possível excluir a planta.");
  } finally { conexao?.release(); }
});
router.get("/sensores", exigirAutenticacao, async (_q, s) => {
  try {
    const [r] = await db.execute("SELECT id_sensor,tipo_sensor,situaçao AS situacao,id_planta_fk,nome_sensor FROM sensor WHERE excluido=FALSE ORDER BY id_sensor");
    sucesso(s, r);
  } catch (e) {
    fail(s, e);
  }
});
router.get("/sensores/:id", exigirAutenticacao, async (q, s) => {
  try {
    const [r] = await db.execute("SELECT id_sensor,tipo_sensor,situaçao AS situacao,id_planta_fk,nome_sensor FROM sensor WHERE id_sensor=? AND excluido=FALSE", [q.params.id]);
    r[0] ? sucesso(s, r[0]) : erro(s, 404, "Sensor não encontrado.");
  } catch (e) {
    fail(s, e);
  }
});
router.post("/sensores", exigirAutenticacao, async (q, s) => {
  const { tipo_sensor, situacao = true, id_planta_fk } = q.body || {};
  if (!tipo_sensor?.trim() || (!Number.isInteger(Number(id_planta_fk)) || Number(id_planta_fk) <= 0))
    return erro(s, 400, "Tipo de sensor e ID de planta são obrigatórios.");
  try {
    const [r] = await db.execute("INSERT INTO sensor(tipo_sensor,situaçao,id_planta_fk) VALUES(?,?,?)", [tipo_sensor.trim(), (situacao === true || situacao === 1 || situacao === "true"), Number(id_planta_fk)]);
    s.status(201).json({ success: true, data: { id_sensor: r.insertId } });
  } catch (e) {
    if (e.code === "ER_NO_REFERENCED_ROW_2") return erro(s, 400, "A planta selecionada não existe. Atualize a lista.");
    fail(s, e, "Falha ao cadastrar sensor.");
  }
});
router.put("/sensores/:id", exigirAutenticacao, async (q, s) => {
  const id = Number(q.params.id);
  const { nome_sensor, tipo_sensor, situacao, id_planta_fk } = q.body || {};
  if (!Number.isSafeInteger(id) || id < 1) return erro(s, 400, "ID inválido.");
  if (nome_sensor != null && (typeof nome_sensor !== "string" || !nome_sensor.trim() || nome_sensor.trim().length > 80)) return erro(s, 400, "Informe um nome de até 80 caracteres.");
  if (tipo_sensor != null && (typeof tipo_sensor !== "string" || !tipo_sensor.trim() || tipo_sensor.trim().length > 20)) return erro(s, 400, "Informe um tipo de até 20 caracteres.");
  if (situacao != null && ![true, false, 0, 1, "true", "false"].includes(situacao)) return erro(s, 400, "Situação inválida.");
  const ativo = situacao == null ? null : [true, 1, "true"].includes(situacao);
  try {
    const [r] = await db.execute("UPDATE sensor SET nome_sensor=COALESCE(?,nome_sensor),tipo_sensor=COALESCE(?,tipo_sensor),situaçao=COALESCE(?,situaçao),id_planta_fk=COALESCE(?,id_planta_fk) WHERE id_sensor=? AND excluido=FALSE", [nome_sensor?.trim() ?? null, tipo_sensor?.trim() ?? null, ativo, id_planta_fk ?? null, id]);
    if (!r.affectedRows) return erro(s, 404, "Sensor não encontrado.");
    if (ativo === false && Number(obterConfiguracao().id_sensor_fk) === id) { await desvincularSensor(id); limparLeituraAtual(); }
    s.json({ success: true });
  } catch (e) { fail(s, e); }
});
router.delete("/sensores/:id", exigirAutenticacao, async (q, s) => {
  const id = Number(q.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return erro(s, 400, "ID inválido.");
  try {
    const [r] = await db.execute("DELETE FROM sensor WHERE id_sensor=? AND excluido=FALSE AND NOT EXISTS (SELECT 1 FROM leituras_sensores WHERE id_sensor_fk=?)", [id, id]);
    let historicoPreservado = false;
    if (!r.affectedRows) {
      const [arquivado] = await db.execute("UPDATE sensor SET excluido=TRUE,situaçao=FALSE WHERE id_sensor=? AND excluido=FALSE", [id]);
      if (!arquivado.affectedRows) return erro(s, 404, "Sensor não encontrado.");
      historicoPreservado = true;
    }
    if (Number(obterConfiguracao().id_sensor_fk) === id) { await desvincularSensor(id); limparLeituraAtual(); }
    s.json({ success: true, historicoPreservado });
  } catch (e) { fail(s, e, "Não foi possível excluir o sensor."); }
});
router.post("/equipamentos", exigirAutenticacao, async (q, s) => {
  const { nome_equipamento, tipo = null, status_equi = "Ativo", id_planta_fk } = q.body || {};
  if (!nome_equipamento?.trim() || (!Number.isInteger(Number(id_planta_fk)) || Number(id_planta_fk) <= 0))
    return erro(s, 400, "Nome e ID de planta são obrigatórios.");
  try {
    const [r] = await db.execute("INSERT INTO equipamento(nome_equipamento,tipo,status_equi,id_planta_fk) VALUES(?,?,?,?)", [nome_equipamento.trim(), tipo, status_equi, Number(id_planta_fk)]);
    s.status(201).json({ success: true, data: { id_equipamento: r.insertId } });
  } catch (e) {
    if (e.code === "ER_NO_REFERENCED_ROW_2") return erro(s, 400, "A planta selecionada não existe. Atualize a lista.");
    fail(s, e, "Falha ao cadastrar equipamento.");
  }
});
export default router;
