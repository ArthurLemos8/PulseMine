import { conexaoBancoDados as db } from "./banco.js";

function erroFiltro(mensagem) {
  throw Object.assign(new Error(mensagem), { status: 400 });
}

function inteiro(valor, nome, maximo = Number.MAX_SAFE_INTEGER) {
  if (typeof valor !== "string" || !/^\d+$/.test(valor) || !Number.isSafeInteger(Number(valor)) || Number(valor) < 1 || Number(valor) > maximo) erroFiltro(nome + " inválido.");
  return Number(valor);
}

function data(valor) {
  if (typeof valor !== "string") erroFiltro("Data inválida.");
  const convertida = new Date(valor);
  if (!Number.isFinite(convertida.getTime()) || convertida.toISOString() !== valor) erroFiltro("Data inválida.");
  return convertida;
}

export async function consultarHistorico(filtros = {}) {
  const limite = filtros.limite === undefined ? 50 : inteiro(filtros.limite, "Limite", 500);
  const inicio = filtros.inicio === undefined ? null : data(filtros.inicio);
  const fim = filtros.fim === undefined ? null : data(filtros.fim);
  if (inicio && fim && inicio >= fim) erroFiltro("A data final deve ser posterior à inicial.");
  const condicoes = [], valores = [];
  if (inicio) { condicoes.push("l.data_criacao >= ?"); valores.push(inicio); }
  if (fim) { condicoes.push("l.data_criacao < ?"); valores.push(fim); }
  if (filtros.sensor !== undefined) { condicoes.push("l.id_sensor_fk = ?"); valores.push(inteiro(filtros.sensor, "Sensor")); }
  if (filtros.antes !== undefined) { condicoes.push("l.id < ?"); valores.push(inteiro(filtros.antes, "Registro")); }
  const onde = condicoes.length ? " WHERE " + condicoes.join(" AND ") : "";
  const [registros] = await db.execute("SELECT l.id,l.id_sensor_fk,l.data_criacao,l.valor_vibracao,l.dispositivo,s.nome_sensor,p.areaOpera AS planta,(SELECT a.tipo_alerta FROM alerta a WHERE a.id_leitura_fk=l.id ORDER BY a.id_alerta DESC LIMIT 1) AS nivel_alerta FROM leituras_sensores l LEFT JOIN sensor s ON s.id_sensor=l.id_sensor_fk LEFT JOIN plantamineracao p ON p.id_planta=s.id_planta_fk" + onde + " ORDER BY l.id DESC LIMIT " + (limite + 1), valores);
  const leituras = registros.slice(0, limite);
  return { data: leituras, proximo: registros.length > limite ? leituras[leituras.length - 1].id : null };
}
