// A tela mostra os alertas gravados no banco, sem recalculá-los.
window.PulseMineAlertasService = {
  async listar() {
    return (await window.PulseMineAPI.get("/alertas", { cache: "no-store" })).data;
  }
};
