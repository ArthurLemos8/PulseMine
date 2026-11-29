// Todas as páginas usam esta função para conversar com o backend.
async function requisicaoAPI(endpoint, metodo = "GET", dados, opcoes = {}) {
  const token = sessionStorage.getItem("pulseMineToken");
  const headers = { Accept: "application/json", ...opcoes.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (dados !== undefined) headers["Content-Type"] = "application/json";
  const resposta = await fetch(window.PULSEMINE_API_URL + endpoint, {
    ...opcoes, method: metodo, headers,
    body: dados === undefined ? undefined : JSON.stringify(dados),
    signal: opcoes.signal || AbortSignal.timeout(8000)
  }).catch(() => { throw new Error("Não foi possível acessar o servidor."); });
  const resultado = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    if (resposta.status === 401 && !endpoint.startsWith("/auth/") && endpoint !== "/usuarios/me/senha") {
      sessionStorage.removeItem("pulseMineToken");
      location.href = "../login/login.html";
    }
    throw new Error(resultado?.message || `Erro HTTP ${resposta.status}`);
  }
  if (!resultado) throw new Error("Resposta inválida do servidor.");
  return resultado;
}
window.PulseMineAPI = {
  get: (rota, opcoes) => requisicaoAPI(rota, "GET", undefined, opcoes),
  post: (rota, dados, opcoes) => requisicaoAPI(rota, "POST", dados, opcoes),
  put: (rota, dados, opcoes) => requisicaoAPI(rota, "PUT", dados, opcoes),
  patch: (rota, dados, opcoes) => requisicaoAPI(rota, "PATCH", dados, opcoes),
  delete: (rota, opcoes) => requisicaoAPI(rota, "DELETE", undefined, opcoes)
};
