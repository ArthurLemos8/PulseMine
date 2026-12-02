document.addEventListener("DOMContentLoaded", () => {
  const elemento = id => document.getElementById(id);
  const servico = window.PulseMineDashboardService;
  const formulario = elemento("filtroHistorico");
  const inicio = elemento("inicioHistorico");
  const fim = elemento("fimHistorico");
  const sensor = elemento("sensorHistorico");
  const tabela = elemento("registrosHistorico");
  const mensagem = elemento("mensagemHistorico");
  const anterior = elemento("anteriorHistorico");
  const proximo = elemento("proximoHistorico");
  const botaoGrafico = elemento("graficoHistorico");
  let filtros = {}, paginas = [null], pagina = 0, seguinte = null, consulta = 0;

  function datas() {
    const inicial = inicio.value ? new Date(inicio.value) : null;
    const final = fim.value ? new Date(fim.value) : null;
    if ((inicial && !Number.isFinite(inicial.getTime())) || (final && !Number.isFinite(final.getTime()))) throw new Error("Informe uma data e hora válida.");
    if (final) final.setTime(final.getTime() + 60000);
    if (inicial && final && inicial >= final) throw new Error("A data inicial não pode ser posterior à final.");
    return { inicio: inicial?.toISOString(), fim: final?.toISOString() };
  }

  function renderizar(registros) {
    tabela.replaceChildren();
    for (const leitura of registros) {
      const linha = document.createElement("tr");
      const data = new Date(leitura.data_criacao);
      const valor = leitura.valor_vibracao == null ? null : Number(leitura.valor_vibracao);
      const nivel = leitura.nivel_alerta === "critico" ? "Crítico" : leitura.nivel_alerta ? "Atenção" : "Normal";
      const valores = [data.toLocaleDateString("pt-BR"), data.toLocaleTimeString("pt-BR"), leitura.nome_sensor || `Sensor ${leitura.id_sensor_fk ?? "—"}`, leitura.planta || "—", leitura.dispositivo || "—", valor !== null && Number.isFinite(valor) ? valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : "—", nivel];
      for (const [i, texto] of valores.entries()) {
        const celula = document.createElement("td");
        celula.textContent = texto;
        if (i === 6) celula.className = "nivel-historico " + (nivel === "Crítico" ? "critico" : nivel === "Atenção" ? "atencao" : "normal");
        linha.appendChild(celula);
      }
      tabela.appendChild(linha);
    }
  }

  async function carregar(destino = 0, cursor = null) {
    const atual = ++consulta;
    anterior.disabled = proximo.disabled = true;
    mensagem.textContent = "Carregando histórico...";
    try {
      const resultado = await servico.obterHistorico({ ...filtros, antes: cursor });
      if (atual !== consulta) return;
      pagina = destino;
      paginas[pagina] = cursor;
      paginas.length = pagina + 1;
      seguinte = resultado.proximo;
      renderizar(resultado.data);
      elemento("paginaHistorico").textContent = `Página ${pagina + 1}`;
      mensagem.textContent = resultado.data.length ? `${resultado.data.length} leituras nesta página, em ordem de registro, das últimas gravadas às mais antigas.` : "Nenhuma leitura encontrada neste período.";
      anterior.disabled = pagina === 0;
      proximo.disabled = !seguinte;
    } catch (erro) {
      if (atual !== consulta) return;
      mensagem.textContent = erro.message;
      anterior.disabled = pagina === 0;
      proximo.disabled = !seguinte;
    }
  }

  function filtrar() {
    try {
      filtros = { ...datas(), sensor: sensor.value };
      pagina = 0; paginas = [null]; seguinte = null;
      tabela.replaceChildren();
      elemento("paginaHistorico").textContent = "Página 1";
      carregar();
    } catch (erro) { mensagem.textContent = erro.message; }
  }

  formulario.addEventListener("submit", evento => { evento.preventDefault(); filtrar(); });
  elemento("limparHistorico").addEventListener("click", () => { formulario.reset(); filtrar(); window.PulseMineGrafico.voltarAoVivo(); });
  anterior.addEventListener("click", () => { if (pagina > 0) carregar(pagina - 1, paginas[pagina - 1]); });
  proximo.addEventListener("click", () => { if (seguinte) carregar(pagina + 1, seguinte); });
  botaoGrafico.addEventListener("click", async () => {
    botaoGrafico.disabled = true;
    try {
      const periodo = datas();
      await window.PulseMineGrafico.filtrar(periodo.inicio, periodo.fim);
      document.getElementById("areaGrafico").closest(".grafico-container").scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (erro) { mensagem.textContent = erro.message; }
    finally { botaoGrafico.disabled = false; }
  });

  servico.obterSensores().then(sensores => {
    for (const item of sensores) {
      const opcao = document.createElement("option");
      opcao.value = item.id_sensor;
      opcao.textContent = item.nome_sensor || `Sensor ${item.id_sensor}`;
      sensor.appendChild(opcao);
    }
  }).catch(() => {});
  carregar();
});
