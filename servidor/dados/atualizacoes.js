import { conexaoBancoDados as db } from "./banco.js";

export async function atualizarBanco() {
  for (const [nome, definicao] of [["nome_sensor", "VARCHAR(80) NULL"], ["excluido", "BOOLEAN NOT NULL DEFAULT FALSE"]]) {
    const [colunas] = await db.query("SHOW COLUMNS FROM sensor LIKE ?", [nome]);
    if (!colunas.length) {
      try { await db.query(`ALTER TABLE sensor ADD COLUMN ${nome} ${definicao}`); }
      catch (erro) { if (erro.code !== "ER_DUP_FIELDNAME") throw erro; }
    }
  }
  await db.query(`CREATE TABLE IF NOT EXISTS notificacao_email (
    id_usuario INT PRIMARY KEY, ativo BOOLEAN NOT NULL DEFAULT FALSE,
    email_destino VARCHAR(254) NULL,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
  ) ENGINE=InnoDB`);
  const [colunasEmail] = await db.query("SHOW COLUMNS FROM notificacao_email LIKE ?", ["email_destino"]);
  if (!colunasEmail.length) {
    try { await db.query("ALTER TABLE notificacao_email ADD COLUMN email_destino VARCHAR(254) NULL"); }
    catch (erro) { if (erro.code !== "ER_DUP_FIELDNAME") throw erro; }
  }
}
