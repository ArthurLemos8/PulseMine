import crypto from "node:crypto";
const secret = process.env.JWT_SECRET;
if (!secret) {
  throw new Error("JWT_SECRET não configurado.");
}
export function criarToken(user) {
  const h = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const p = Buffer.from(JSON.stringify({ sub: user.id_usuario, email: user.email, exp: Math.floor(Date.now() / 1000) + 43200 })).toString("base64url");
  return `${h}.${p}.${crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest("base64url")}`;
}
export function exigirAutenticacao(req, res, next) {
  try {
    const [h, p, s] = (req.headers.authorization || "").replace(/^Bearer\s+/, "").split(".");
    if (!h || !p || !s)
      throw Error();
    const a = crypto.createHmac("sha256", secret).update(`${h}.${p}`).digest(), b = Buffer.from(s, "base64url");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b))
      throw Error();
    const data = JSON.parse(Buffer.from(p, "base64url").toString());
    if (!data.sub || data.exp < Math.floor(Date.now() / 1000))
      throw Error();
    req.usuario = { id_usuario: Number(data.sub), email: data.email };
    next();
  }
  catch {
    res.status(401).json({ success: false, message: "Sessão inválida ou expirada. Entre novamente." });
  }
}
