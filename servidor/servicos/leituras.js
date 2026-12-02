import { avisarFalhaCritica } from "./notificacoes.js";
import { obterConfiguracao } from "./configuracao.js";
import { conexaoBancoDados as db } from "../dados/banco.js";

 
export async function salvarLeitura({ dispositivo = "Arduino ADXL345", numero_leitura = null, valor_vibracao, id_sensor_fk }) {
  const valor = Number(valor_vibracao);
  const id = Number(id_sensor_fk);
  if (valor_vibracao == null || valor_vibracao === "" || !Number.isFinite(valor) || valor < 0 || !Number.isInteger(id) || id < 1) {
    throw Object.assign(new Error("Leitura ou sensor inválido."), { status: 400 });
  }
  const conexao = await db.getConnection();
  try {
    await conexao.beginTransaction();
    const [sensores] = await conexao.execute("SELECT id_sensor FROM sensor WHERE id_sensor=? AND situaçao=TRUE AND excluido=FALSE FOR UPDATE", [id]);
    if (!sensores.length) throw Object.assign(new Error(`Sensor ${id} não cadastrado ou inativo.`), { status: 404 });
    const [resultado] = await conexao.execute("INSERT INTO leituras_sensores(dispositivo,numero_leitura,valor_vibracao,id_sensor_fk) VALUES(?,?,?,?)", [String(dispositivo).slice(0,100), numero_leitura, valor, id]);
    const [leituras] = await conexao.execute("SELECT * FROM leituras_sensores WHERE id=?", [resultado.insertId]);
     
    const registrado = Number(leituras[0].valor_vibracao);
    const { atencao, critico } = obterConfiguracao();
    const nivel = registrado >= critico ? "critico" : registrado >= atencao ? "aviso" : null;
    if (nivel) await conexao.execute("INSERT INTO alerta(tipo_alerta,mensagem,status_resoluçao,id_leitura_fk) VALUES(?,?,?,?)", [nivel, `Leitura ${resultado.insertId}: aceleração dinâmica ${registrado.toFixed(2)} g`, "Pendente", resultado.insertId]);
    await conexao.commit();
    if (nivel === "critico") void avisarFalhaCritica(id, registrado, critico);
    return leituras[0];
  } catch (erro) {
    await conexao.rollback();
    throw erro;
  } finally {
    conexao.release();
  }
}
