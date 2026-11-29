import crypto from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(crypto.scrypt);
export async function gerarHashSenha(senha) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(senha, salt, 64)).toString("hex")}`;
}
export async function compararSenha(senha, stored) {
  if (typeof stored !== "string")
    return false;
  if (!stored.includes(":"))
    return senha === stored;
  const [salt, hex] = stored.split(":");
  const original = Buffer.from(hex, "hex");
  const atual = await scrypt(senha, salt, original.length);
  return original.length === atual.length && crypto.timingSafeEqual(original, atual);
}
