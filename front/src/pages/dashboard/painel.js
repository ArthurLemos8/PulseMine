document.addEventListener("DOMContentLoaded", () => {
  const elemento = (id) => document.getElementById(id);

  const dataAtual = elemento("dataAtual");
  const horaAtual = elemento("horaAtual");

  const valorVibracao = elemento("valorVibracao");
  const statusVibracao = elemento("statusVibracao");
  const valorAlertas = elemento("valorAlertas");
  const statusAlertas = elemento("statusAlertas");
  const valorEquipamentos = elemento("valorEquipamentos");
  const statusEquipamentos = elemento("statusEquipamentos");
  const valorSensores = elemento("valorSensores");
  const statusSensores = elemento("statusSensores");

  const areaGrafico = elemento("areaGrafico");
  const linhaGrafico = elemento("linhaGrafico");
  const eixoX = elemento("eixoX");
  const btnPeriodo = elemento("btnPeriodo");
  const seletorSensor = elemento("seletorSensor");
  let sensorSelecionado = "";
  let periodoHistorico = null;
  let consultaGrafico = 0;

  const btnNotificacoes = elemento("btnNotificacoes");
  const notificacoesContagem = elemento("notificacoesContagem");
  const painelNotificacoes = elemento("painelNotificacoes");
  const listaNotificacoes = elemento("listaNotificacoes");
  const btnMarcarLidas = elemento("btnMarcarLidas");

  const avisoDados = document.querySelector(".aviso-dados");

  let LIMITE_ATENCAO = 0.8;
  let LIMITE_CRITICO = 1.5;

  let leituras = [];
  let arduino = { online: false, valor: null };
  let fimGrafico = Date.now();
  let historicoCarregado = false;
  let periodoMinutos = 3;
  let notificacoes = [];
  let ultimaLeituraProcessada = null;
  let primeiraConsulta = true;
  let carregando = false;
  let temporizadorToast;

  function definirVisibilidade(alvo, visivel) {
    if (!alvo) return;

    alvo.hidden = !visivel;

    if (visivel) {
      alvo.style.removeProperty("display");
    } else {
      alvo.style.display = "none";
    }
  }

  function atualizarDataHora() {
    const agora = new Date();

    if (dataAtual) {
      dataAtual.textContent = agora.toLocaleDateString("pt-BR");
    }

    if (horaAtual) {
      horaAtual.textContent = agora.toLocaleTimeString("pt-BR");
    }
  }

  function mostrarMensagem(mensagem) {
    const toast = elemento("mensagemToast");

    if (!toast) return;

    toast.textContent = mensagem;
    definirVisibilidade(toast, true);

    clearTimeout(temporizadorToast);

    temporizadorToast = setTimeout(() => {
      definirVisibilidade(toast, false);
    }, 3500);
  }

  function obterValor(leitura) {
    if (leitura.valor_vibracao == null || leitura.valor_vibracao === "") return null;
    const valor = Number(leitura.valor_vibracao);
    return Number.isFinite(valor) ? valor : null;
  }

  function obterIdentificador(leitura) {
    return String(leitura.id);
  }

  function obterDataLeitura(leitura) {
    if (!leitura.data_criacao) return null;
    const data = new Date(leitura.data_criacao);
    return Number.isNaN(data.getTime()) ? null : data;
  }

  function obterStatus(valor) {
    if (valor >= LIMITE_CRITICO) {
      return {
        classe: "critico",
        texto: "Crítico",
      };
    }

    if (valor >= LIMITE_ATENCAO) {
      return {
        classe: "atencao",
        texto: "Atenção",
      };
    }

    return {
      classe: "normal",
      texto: "Normal",
    };
  }

  function atualizarStatusVibracao(valor) {
    if (valorVibracao) {
      valorVibracao.textContent = valor.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }

    if (!statusVibracao) return;

    const status = obterStatus(valor);

    statusVibracao.textContent = status.texto;

    statusVibracao.classList.remove("normal", "atencao", "critico");

    statusVibracao.classList.add(status.classe);

    const cores = {
      normal: "#28a745",
      atencao: "#f0ad4e",
      critico: "#ff4d4f",
    };

    statusVibracao.style.color = cores[status.classe];
  }

  function atualizarArduino() {
    if (arduino.online && arduino.valor !== null) {
      atualizarStatusVibracao(arduino.valor);
      statusVibracao.textContent = "Arduino online · " + statusVibracao.textContent;
    } else {
      valorVibracao.textContent = "—";
      statusVibracao.textContent = arduino.semArduino ? "Sensor sem Arduino vinculado" : "Arduino offline";
      statusVibracao.classList.remove("normal", "atencao", "critico");
      statusVibracao.style.color = "#ff4d4f";
    }
  }

  function obterLeiturasVisiveis() {
    const agora = fimGrafico;
    const limite = agora - periodoMinutos * 60 * 1000;

    return leituras.filter((leitura) => {
      const data = obterDataLeitura(leitura);

      return data && data.getTime() >= limite && data.getTime() <= agora;
    });
  }

  function atualizarIndicadores() {
    const visiveis = obterLeiturasVisiveis();

    if (visiveis.length === 0) {
      if (valorVibracao) valorVibracao.textContent = "—";
      if (valorAlertas) valorAlertas.textContent = "—";
      if (valorEquipamentos) valorEquipamentos.textContent = "—";
      if (valorSensores) valorSensores.textContent = "—";

      atualizarArduino();
      if (statusAlertas) statusAlertas.textContent = "Sem dados para calcular";
      if (statusEquipamentos) statusEquipamentos.textContent = "Sem dados";
      if (statusSensores) statusSensores.textContent = "Sem dados";

      return;
    }

    atualizarArduino();

    const totalAlertas = visiveis.filter((leitura) => {
      const valor = obterValor(leitura);

      return leitura.nivel_alerta !== undefined ? Boolean(leitura.nivel_alerta) : valor !== null && valor >= LIMITE_ATENCAO;
    }).length;

    if (valorAlertas) {
      valorAlertas.textContent = totalAlertas;
    }

    if (statusAlertas) {
      statusAlertas.textContent =
        totalAlertas === 0
          ? "Nenhuma leitura acima do limite"
          : `${totalAlertas} leituras com alerta registrado`;
    }

    const equipamentos = new Set(
      visiveis.map((leitura) => leitura.dispositivo).filter(Boolean),
    );

    const sensores = new Set(
      visiveis
        .map((leitura) => leitura.id_sensor_fk)
        .filter((id) => id !== undefined && id !== null),
    );

    if (valorEquipamentos) {
      valorEquipamentos.textContent = equipamentos.size;
    }

    if (statusEquipamentos) {
      statusEquipamentos.textContent = "Identificados nas leituras";
    }

    if (valorSensores) {
      valorSensores.textContent = sensores.size;
    }

    if (statusSensores) {
      statusSensores.textContent = "Com leituras registradas";
    }
  }

  function atualizarEixoX(temRegistros) {
    const marcacoes = Array.from(eixoX.querySelectorAll("span"));
    const fim = periodoHistorico?.fim ?? fimGrafico;
    const inicio = periodoHistorico?.inicio ?? fimGrafico - periodoMinutos * 60000;
    marcacoes.forEach((marcacao, i) => {
      const hora = new Date(inicio + (fim - inicio) * i / (marcacoes.length - 1 || 1));
      const formato = { hour: "2-digit", minute: "2-digit", second: "2-digit" };
      if (new Date(inicio).toDateString() !== new Date(fim).toDateString()) {
        formato.day = "2-digit";
        formato.month = "2-digit";
      }
      marcacao.textContent = temRegistros ? hora.toLocaleString("pt-BR", formato) : "—";
    });
  }

  function atualizarGrafico() {
    const registros = periodoHistorico?.leituras ?? obterLeiturasVisiveis();
    const maximo = 3, largura = 600, altura = 250;
    const fim = periodoHistorico?.fim ?? fimGrafico;
    const inicio = periodoHistorico?.inicio ?? fimGrafico - periodoMinutos * 60000;
    document.querySelectorAll(".eixo-y span").forEach((marca, i) => {
      marca.textContent = (maximo - maximo / 4 * i).toLocaleString("pt-BR");
    });

     
    let segmentos = [], anterior = null;
    for (const leitura of registros) {
      const hora = obterDataLeitura(leitura).getTime();
      const x = largura * (hora - inicio) / (fim - inicio);
      const y = altura - altura * Math.min(maximo, Math.max(0, obterValor(leitura))) / maximo;
      if (anterior === null || hora - anterior > 3000) segmentos.push([]);
      segmentos[segmentos.length - 1].push({ x, y });
      anterior = hora;
    }
    const linhas = [], areas = [];
    for (const pontos of segmentos) {
      const linha = pontos.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
      linhas.push(pontos.length === 1 ? linha + " l 0.01 0" : linha);
      areas.push(`${linha} L ${pontos[pontos.length - 1].x.toFixed(2)} ${altura} L ${pontos[0].x.toFixed(2)} ${altura} Z`);
    }
    linhaGrafico.setAttribute("d", linhas.join(" "));
    areaGrafico.setAttribute("d", areas.join(" "));
    atualizarEixoX(registros.length > 0);
  }

  function renderizarNotificacoes() {
    if (!listaNotificacoes) return;

    listaNotificacoes.replaceChildren();

    if (notificacoes.length === 0) {
      const vazio = document.createElement("div");

      vazio.className = "notificacao-vazia";
      vazio.textContent = "Nenhuma notificação.";

      listaNotificacoes.appendChild(vazio);
    }

    notificacoes.forEach((notificacao) => {
      const item = document.createElement("div");

      item.className = "notificacao-item";

      if (notificacao.lida) {
        item.classList.add("lida");
      }

      item.classList.add(`notificacao-${notificacao.tipo}`);

      const titulo = document.createElement("strong");
      titulo.textContent = notificacao.titulo;

      const descricao = document.createElement("p");
      descricao.textContent = notificacao.mensagem;

      const horario = document.createElement("small");
      horario.textContent = notificacao.horario.toLocaleTimeString("pt-BR");

      item.append(titulo, descricao, horario);
      listaNotificacoes.appendChild(item);
    });

    const naoLidas = notificacoes.filter(
      (notificacao) => !notificacao.lida,
    ).length;

    if (notificacoesContagem) {
      notificacoesContagem.textContent = naoLidas;
      notificacoesContagem.hidden = naoLidas === 0;
    }
  }

  function adicionarNotificacao(titulo, mensagem, tipo) {
    notificacoes.unshift({
      titulo,
      mensagem,
      tipo,
      horario: new Date(),
      lida: false,
    });

    notificacoes = notificacoes.slice(0, 30);

    renderizarNotificacoes();
  }

  function analisarNovasLeituras() {
    if (leituras.length === 0) return;

    const ultima = leituras[leituras.length - 1];

    const chaveAtual = obterIdentificador(ultima, leituras.length - 1);

    let novasLeituras = [];

    if (primeiraConsulta) {
      novasLeituras = [ultima];
      primeiraConsulta = false;
    } else {
      const indiceAnterior = leituras.findIndex(
        (leitura, indice) =>
          obterIdentificador(leitura, indice) === ultimaLeituraProcessada,
      );

      novasLeituras =
        indiceAnterior >= 0 ? leituras.slice(indiceAnterior + 1) : [ultima];
    }

    novasLeituras.forEach((leitura) => {
      const valor = obterValor(leitura);

      if (valor === null || (leitura.nivel_alerta !== undefined ? !leitura.nivel_alerta : valor < LIMITE_ATENCAO)) return;

      const dispositivo = leitura.dispositivo || "Equipamento não identificado";

      if (leitura.nivel_alerta !== undefined ? leitura.nivel_alerta === "critico" : valor >= LIMITE_CRITICO) {
        adicionarNotificacao(
          "Nível crítico de vibração",
          `${dispositivo}: ${valor.toLocaleString("pt-BR")} g.`,
          "critico",
        );
      } else {
        adicionarNotificacao(
          "Atenção à aceleração",
          `${dispositivo}: ${valor.toLocaleString("pt-BR")} g.`,
          "atencao",
        );
      }
    });

    ultimaLeituraProcessada = chaveAtual;
  }

  async function carregarLeituras() {
    if (carregando || !sensorSelecionado) return;
    const sensor = sensorSelecionado;

    carregando = true;

    try {
      const servico = window.PulseMineDashboardService;
      const estavaOnline = arduino.online;
      const status = await servico.obterStatusArduino();
      if (Number.isFinite(status.atencao)) LIMITE_ATENCAO = status.atencao;
      if (Number.isFinite(status.critico)) LIMITE_CRITICO = status.critico;
      if (sensor !== sensorSelecionado) return;
      elemento("btnVincularArduino").disabled = String(status.id_sensor_fk) === sensor;
      elemento("btnVincularArduino").textContent = String(status.id_sensor_fk) === sensor ? "Arduino vinculado" : "Vincular Arduino";
      arduino = String(status.id_sensor_fk) === sensor ? status : { online: false, valor: null, semArduino: true };
      atualizarArduino();
       
      if (arduino.online) fimGrafico = Date.now();
      if (!arduino.online && !estavaOnline && historicoCarregado) {
        if (avisoDados) avisoDados.textContent = (arduino.semArduino ? "Sensor sem Arduino vinculado — histórico preservado." : "Arduino offline — histórico preservado. Aguardando reconexão.");
        return;
      }
      const dados = await servico.obterLeituras(sensor);
      if (sensor !== sensorSelecionado) return;

      if (!Array.isArray(dados)) {
        throw new Error("O servidor não retornou uma lista de leituras.");
      }

      leituras = dados
        .filter((leitura) => String(leitura.id_sensor_fk) === sensor && obterValor(leitura) !== null)
        .sort((a, b) => {
          const dataA = obterDataLeitura(a);
          const dataB = obterDataLeitura(b);

          if (!dataA && !dataB) return 0;
          if (!dataA) return -1;
          if (!dataB) return 1;

          return dataA.getTime() - dataB.getTime();
        });

      if (!arduino.online && leituras.length) {
        const hora = obterDataLeitura(leituras[leituras.length - 1])?.getTime();
        if (hora) fimGrafico = historicoCarregado ? Math.max(fimGrafico, hora) : hora;
      }
      historicoCarregado = true;
      if (arduino.online) analisarNovasLeituras();
      else if (leituras.length) {
        ultimaLeituraProcessada = obterIdentificador(leituras[leituras.length - 1], leituras.length - 1);
        primeiraConsulta = false;
      }
      atualizarIndicadores();
      atualizarGrafico();

      if (avisoDados) {
        avisoDados.textContent = arduino.online ? `Arduino online. ${leituras.length} leituras disponíveis.` : (arduino.semArduino ? "Sensor sem Arduino vinculado — histórico preservado." : "Arduino offline — histórico preservado. Aguardando reconexão.");
      }
    } catch (erro) {
      if (sensor !== sensorSelecionado) return;
      arduino = { online: false, valor: null };
      atualizarArduino();
      statusVibracao.textContent = "Comunicação indisponível";
      console.error("Erro ao carregar as leituras:", erro);

      if (avisoDados) {
        avisoDados.textContent = erro.message.includes("endereço do servidor")
          ? "Configure o endereço público da API para carregar os dados."
          : `Não foi possível carregar as leituras: ${erro.message}`;
      }
    } finally {
      carregando = false;
      if (sensor !== sensorSelecionado) carregarLeituras();
    }
  }

  function marcarNotificacoesComoLidas() {
    notificacoes = notificacoes.map((notificacao) => ({
      ...notificacao,
      lida: true,
    }));

    renderizarNotificacoes();
    mostrarMensagem("Notificações marcadas como lidas.");
  }

  function voltarAoMonitoramento() {
    consultaGrafico++;
    periodoHistorico = null;
    elemento("avisoPeriodoGrafico").hidden = true;
    btnPeriodo.textContent = `Últimos ${periodoMinutos} min`;
    atualizarGrafico();
  }

  window.PulseMineGrafico = {
    async filtrar(inicio, fim) {
      if (!sensorSelecionado) throw new Error("Selecione um sensor no monitoramento.");
      if (!inicio || !fim || new Date(inicio) >= new Date(fim)) throw new Error("Informe a data e hora inicial e final do gráfico.");
      const consulta = ++consultaGrafico;
      const sensor = sensorSelecionado;
      const resultado = await window.PulseMineDashboardService.obterHistorico({ inicio, fim, sensor, limite: 500 });
      if (consulta !== consultaGrafico || sensor !== sensorSelecionado) return;
      periodoHistorico = {
        inicio: new Date(inicio).getTime(), fim: new Date(fim).getTime(),
        leituras: resultado.data.filter(l => obterValor(l) !== null && obterDataLeitura(l)).sort((a, b) => obterDataLeitura(a) - obterDataLeitura(b))
      };
      btnPeriodo.textContent = "Voltar ao vivo";
      const aviso = elemento("avisoPeriodoGrafico");
      aviso.hidden = false;
      aviso.textContent = `Histórico do gráfico: ${new Date(inicio).toLocaleString("pt-BR")} até ${new Date(new Date(fim).getTime() - 1).toLocaleString("pt-BR")} · ${periodoHistorico.leituras.length} leituras.` + (resultado.proximo ? " Mostrando as 500 mais recentes do período. Reduza o intervalo para visualizar as demais." : "") + " Valores acima de 3 g aparecem no topo da escala; confira o valor real no histórico geral.";
      atualizarGrafico();
    },
    voltarAoVivo: voltarAoMonitoramento
  };

  function alternarPeriodo() {
    if (periodoHistorico) { voltarAoMonitoramento(); return; }
    consultaGrafico++;
    periodoMinutos = periodoMinutos === 3 ? 5 : 3;

    if (btnPeriodo) {
      btnPeriodo.textContent = `Últimos ${periodoMinutos} min`;
    }

    atualizarIndicadores();
    atualizarGrafico();
  }

  if (btnNotificacoes) {
    btnNotificacoes.addEventListener("click", () => {
      const aberto = painelNotificacoes && !painelNotificacoes.hidden;

      definirVisibilidade(painelNotificacoes, !aberto);

      btnNotificacoes.setAttribute("aria-expanded", String(!aberto));
    });
  }

  if (btnMarcarLidas) {
    btnMarcarLidas.addEventListener("click", marcarNotificacoesComoLidas);
  }

  if (btnPeriodo) {
    btnPeriodo.textContent = `Últimos ${periodoMinutos} min`;
    btnPeriodo.addEventListener("click", alternarPeriodo);
  }

  document.addEventListener("click", (evento) => {
    if (
      painelNotificacoes &&
      btnNotificacoes &&
      !painelNotificacoes.contains(evento.target) &&
      !btnNotificacoes.contains(evento.target)
    ) {
      definirVisibilidade(painelNotificacoes, false);

      btnNotificacoes.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      definirVisibilidade(painelNotificacoes, false);

      btnNotificacoes?.setAttribute("aria-expanded", "false");
    }
  });

  definirVisibilidade(painelNotificacoes, false);
  definirVisibilidade(elemento("mensagemToast"), false);

  atualizarDataHora();
  atualizarIndicadores();
  atualizarGrafico();
  renderizarNotificacoes();

  async function carregarSensores() {
    try {
      const servico = window.PulseMineDashboardService;
      const sensores = await servico.obterSensores();
      const status = await servico.obterStatusArduino();
      seletorSensor.replaceChildren();
      for (const sensor of sensores) {
        const opcao = document.createElement("option");
        opcao.value = String(sensor.id_sensor);
        opcao.textContent = `${sensor.nome_sensor || `Sensor ${sensor.id_sensor}`} · ${sensor.tipo_sensor} · Planta ${sensor.id_planta_fk}`;
        seletorSensor.appendChild(opcao);
      }
      if (!sensores.length) {
        const opcao = document.createElement("option");
        opcao.textContent = "Nenhum sensor cadastrado";
        seletorSensor.appendChild(opcao);
        avisoDados.textContent = "Cadastre um sensor em Configurações.";
        return;
      }
      sensorSelecionado = String(sensores.find(s => Number(s.id_sensor) === Number(status.id_sensor_fk))?.id_sensor ?? sensores[0].id_sensor);
      seletorSensor.value = sensorSelecionado;
      seletorSensor.disabled = false;
      carregarLeituras();
    } catch (erro) {
      avisoDados.textContent = "Não foi possível carregar sensores: " + erro.message;
    }
  }
  seletorSensor.addEventListener("change", () => {
    sensorSelecionado = seletorSensor.value;
    voltarAoMonitoramento();
    leituras = [];
    arduino = { online: false, valor: null };
    fimGrafico = Date.now();
    historicoCarregado = false;
    ultimaLeituraProcessada = null;
    primeiraConsulta = true;
    notificacoes = [];
    renderizarNotificacoes();
    atualizarIndicadores();
    atualizarGrafico();
    carregarLeituras();
  });
  elemento("btnVincularArduino").addEventListener("click", async () => {
    const botao = elemento("btnVincularArduino");
    const id = Number(sensorSelecionado);
    if (!id || !window.confirm(`Vincular o Arduino ao sensor ${id}? As próximas leituras serão gravadas nele.`)) return;
    botao.disabled = true;
    try {
      await window.PulseMineAPI.put("/arduino/sensor", { id_sensor_fk: id });
      mostrarMensagem("Arduino vinculado ao sensor " + id + ".");
      historicoCarregado = false;
      await carregarLeituras();
    } catch (erro) { mostrarMensagem(erro.message); botao.disabled = false; }
  });
  carregarSensores();

  setInterval(atualizarDataHora, 1000);
  setInterval(carregarLeituras, 1000);
});
