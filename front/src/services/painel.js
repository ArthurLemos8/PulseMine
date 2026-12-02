window.PulseMineDashboardService = {
  async obterStatusArduino() {
    return (await window.PulseMineAPI.get("/arduino/status", { cache: "no-store" })).data;
  },
  async obterSensores() {
    return (await window.PulseMineAPI.get("/sensores", { cache: "no-store" })).data;
  },
  async obterLeituras(sensor) {
    return (await window.PulseMineAPI.get("/leituras-sensores?sensor=" + encodeURIComponent(sensor), { cache: "no-store" })).data;
  },
  async obterHistorico(filtros = {}) {
    const parametros = new URLSearchParams();
    for (const [campo, valor] of Object.entries(filtros)) {
      if (valor !== "" && valor != null) parametros.set(campo, valor);
    }
    return window.PulseMineAPI.get("/leituras-sensores/historico?" + parametros.toString(), { cache: "no-store" });
  },
  async obterUltimaLeitura() {
    return (await window.PulseMineAPI.get("/leituras-sensores/ultima")).data;
  }
};
