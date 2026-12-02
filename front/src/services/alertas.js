 
window.PulseMineAlertasService = {
  async listar() {
    return (await window.PulseMineAPI.get("/alertas", { cache: "no-store" })).data;
  }
};
