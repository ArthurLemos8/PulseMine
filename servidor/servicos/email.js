import nodemailer from "nodemailer";

export function emailConfigurado() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function enviarEmail(destinatario, assunto, texto) {
  if (!emailConfigurado()) throw new Error("Serviço de e-mail não configurado.");
  const porta = Number(process.env.SMTP_PORT || 587);
  const transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com", port: porta,
    secure: porta === 465, requireTLS: porta !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10000, socketTimeout: 15000
  });
  return transporte.sendMail({ from: process.env.SMTP_USER, to: destinatario, subject: assunto, text: texto });
}
