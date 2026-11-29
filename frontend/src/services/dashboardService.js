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
  async obterUltimaLeitura() {
    return (await window.PulseMineAPI.get("/leituras-sensores/ultima")).data;
  }
};
