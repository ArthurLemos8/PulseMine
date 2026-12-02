import { conexaoBancoDados as db } from '../dados/banco.js';

 
let configuracao = { atencao: 0.8, critico: 1.5, id_sensor_fk: Number(process.env.ID_SENSOR || 1) };
export function obterConfiguracao() { return { ...configuracao }; }
export function validarLimites(atencao, critico) {
  if (typeof atencao !== 'number' || typeof critico !== 'number' || !Number.isFinite(atencao) || !Number.isFinite(critico) || atencao <= 0 || critico <= atencao || atencao > 0.8 || critico > 1.5 || Math.round(atencao * 100) / 100 !== atencao || Math.round(critico * 100) / 100 !== critico)
    throw new Error('Atenção: 0,01 a 0,80 g; crítico: até 1,50 g e maior que atenção. Use duas casas decimais.');
}
export async function carregarConfiguracao() {
  await db.query(`CREATE TABLE IF NOT EXISTS configuracao_monitoramento (
    id INT PRIMARY KEY, atencao DECIMAL(4,2) NOT NULL, critico DECIMAL(4,2) NOT NULL, id_sensor_fk INT NULL
  )`);
  await db.execute('INSERT IGNORE INTO configuracao_monitoramento(id,atencao,critico,id_sensor_fk) VALUES(1,0.80,1.50,?)', [configuracao.id_sensor_fk]);
  const [[dados]] = await db.execute('SELECT atencao,critico,id_sensor_fk FROM configuracao_monitoramento WHERE id=1');
  configuracao = { atencao: Number(dados.atencao), critico: Number(dados.critico), id_sensor_fk: dados.id_sensor_fk };
  validarLimites(configuracao.atencao, configuracao.critico);
}
export async function salvarLimites(atencao, critico) {
  validarLimites(atencao, critico);
  await db.execute('UPDATE configuracao_monitoramento SET atencao=?,critico=? WHERE id=1', [atencao, critico]);
  configuracao.atencao = atencao;
  configuracao.critico = critico;
}
export async function vincularSensor(id) {
  if (!Number.isSafeInteger(id) || id < 1) throw Object.assign(new Error('Selecione um sensor válido.'), {status:400});
  const [sensores] = await db.execute('SELECT id_sensor FROM sensor WHERE id_sensor=? AND situaçao=TRUE AND excluido=FALSE', [id]);
  if (!sensores.length) throw Object.assign(new Error('Selecione um sensor ativo e cadastrado.'), {status:400});
  await db.execute('UPDATE configuracao_monitoramento SET id_sensor_fk=? WHERE id=1', [id]);
  configuracao.id_sensor_fk = id;
}

export async function desvincularSensor(id) {
  if (Number(configuracao.id_sensor_fk) !== Number(id)) return;
  await db.execute('UPDATE configuracao_monitoramento SET id_sensor_fk=NULL WHERE id=1 AND id_sensor_fk=?', [id]);
  if (Number(configuracao.id_sensor_fk) === Number(id)) configuracao.id_sensor_fk = null;
}
