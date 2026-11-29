import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { conexaoBancoDados as db } from './banco.js';
import { gerarHashSenha } from './senha.js';
const digest = (id, code) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${id}:${code}`).digest('hex');
const emailValido = e => typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const generic = 'Se o e-mail estiver cadastrado, você receberá um código.';
let ready;
function preparar() {
  return ready ??= db.query(`CREATE TABLE IF NOT EXISTS recuperacao_senha (id_usuario INT PRIMARY KEY, codigo_hash CHAR(64) NOT NULL, expira DATETIME NOT NULL, enviado DATETIME NOT NULL, tentativas INT NOT NULL DEFAULT 0, FOREIGN KEY(id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE) ENGINE=InnoDB`).catch(e => {
    ready = undefined;
    throw e;
  });
}
const limits = new Map();
function limitar(req, res, next) {
  const now = Date.now();
  for (const [k, v] of limits)
    if (v.until <= now)
      limits.delete(k);
  const key = req.ip;
  const v = limits.get(key) || { n: 0, until: now + 600000 };
  if (++v.n > 30)
    return res.status(429).json({ success: false, message: 'Aguarde alguns minutos.' });
  limits.set(key, v);
  next();
}
const error = (s, e) => {
  console.error('Recuperação:', e.code || e.message);
  return s.status(503).json({ success: false, message: 'Serviço de recuperação indisponível. Tente novamente mais tarde.' });
};
export function registrarRecuperacao(router) {
  router.post('/auth/recuperar-senha', limitar, async (q, s) => {
    const email = q.body?.email;
    if (!emailValido(email))
      return s.status(400).json({ success: false, message: 'Informe um e-mail válido.' });
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.JWT_SECRET)
      return s.status(503).json({ success: false, message: 'Serviço de e-mail ainda não configurado pelo administrador.' });
    try {
      await preparar();
      const [rows] = await db.execute('SELECT id_usuario,email FROM usuario WHERE email=? LIMIT 1', [email.trim().toLowerCase()]);
      if (!rows.length)
        return s.json({ success: true, message: generic });
      const u = rows[0];
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      const hash = digest(u.id_usuario, code);
      const c = await db.getConnection();
      let send = false;
      try {
        await c.beginTransaction();
        await c.execute('SELECT id_usuario FROM usuario WHERE id_usuario=? FOR UPDATE', [u.id_usuario]);
        const [old] = await c.execute('SELECT id_usuario FROM recuperacao_senha WHERE id_usuario=? AND enviado > NOW()-INTERVAL 60 SECOND', [u.id_usuario]);
        if (!old.length) {
          await c.execute('INSERT INTO recuperacao_senha VALUES(?,?,NOW()+INTERVAL 10 MINUTE,NOW(),0) ON DUPLICATE KEY UPDATE codigo_hash=VALUES(codigo_hash),expira=VALUES(expira),enviado=VALUES(enviado),tentativas=0', [u.id_usuario, hash]);
          send = true;
        }
        await c.commit();
      }
      catch (e) {
        await c.rollback();
        throw e;
      }
      finally {
        c.release();
      }
      if (send) {
        try {
          const port = Number(process.env.SMTP_PORT || 587);
          const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'smtp.gmail.com', port, secure: port === 465, requireTLS: port !== 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 10000, socketTimeout: 15000 });
          await transport.sendMail({ from: process.env.SMTP_USER, to: u.email, subject: 'PulseMine - Recuperação de senha', text: `Seu código é ${code}. Válido por 10 minutos. Se não solicitou, ignore.` });
        }
        catch (e) {
          await db.execute('DELETE FROM recuperacao_senha WHERE id_usuario=? AND codigo_hash=?', [u.id_usuario, hash]);
          throw e;
        }
      }
      return s.json({ success: true, message: generic });
    }
    catch (e) {
      return error(s, e);
    }
  });
  router.post('/auth/redefinir-senha', limitar, async (q, s) => {
    const { email, token, novaSenha } = q.body || {};
    if (!emailValido(email) || typeof token !== 'string' || !/^\d{6}$/.test(token) || typeof novaSenha !== 'string' || novaSenha.length < 8 || novaSenha.length > 128)
      return s.status(400).json({ success: false, message: 'Confira o e-mail, código de seis dígitos e senha de 8 a 128 caracteres.' });
    let c;
    try {
      await preparar();
      c = await db.getConnection();
      await c.beginTransaction();
      const [users] = await c.execute('SELECT id_usuario FROM usuario WHERE email=? LIMIT 1 FOR UPDATE', [email.trim().toLowerCase()]);
      const id = users[0]?.id_usuario;
      const [rows] = id ? await c.execute('SELECT codigo_hash FROM recuperacao_senha WHERE id_usuario=? AND expira>NOW() AND tentativas<5 FOR UPDATE', [id]) : [[]];
      if (!rows.length || !crypto.timingSafeEqual(Buffer.from(rows[0].codigo_hash, 'hex'), Buffer.from(digest(id, token), 'hex'))) {
        if (rows.length)
          await c.execute('UPDATE recuperacao_senha SET tentativas=tentativas+1 WHERE id_usuario=?', [id]);
        await c.commit();
        return s.status(400).json({ success: false, message: 'Código inválido ou expirado.' });
      }
      await c.execute('UPDATE usuario SET senha=? WHERE id_usuario=?', [await gerarHashSenha(novaSenha), id]);
      await c.execute('DELETE FROM recuperacao_senha WHERE id_usuario=?', [id]);
      await c.commit();
      return s.json({ success: true, message: 'Senha alterada.' });
    }
    catch (e) {
      if (c)
        await c.rollback();
      return error(s, e);
    }
    finally {
      c?.release();
    }
  });
}
