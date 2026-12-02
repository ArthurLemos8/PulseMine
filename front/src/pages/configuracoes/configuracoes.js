document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const linksIndice = document.querySelectorAll(".indice a");
  const secoes = document.querySelectorAll(".paineis .painel");

  const formEquipamento = $("formEquipamento");
  const formSensor = $("formSensor");

  const listaSensores = $("listaSensores");
  const estadoSensores = $("estadoSensores");

  let carregandoSensores = false;
  let sensorEditando = null;
  let plantas = [];
  let plantaEditando = null;
  const formPlanta = $("formPlanta");

  async function carregarPlantas(selecionarId) {
    const estado = $("estadoPlantas");
    const lista = $("listaPlantas");
    const seletores = [$("plantaSensor"), $("plantaEquipamento")];
    try {
      const resposta = await window.PulseMineAPI.get("/plantas");
      plantas = resposta.data;
      if (!Array.isArray(plantas)) throw new Error("Lista inválida.");
      for (const seletor of seletores) {
        const anterior = selecionarId ? String(selecionarId) : seletor.value;
        seletor.replaceChildren(new Option("Selecione uma planta", ""));
        for (const planta of plantas) {
          seletor.add(new Option(`${planta.areaOpera || "Planta"} (ID ${planta.id_planta})`, planta.id_planta));
        }
        if (plantas.some(p => String(p.id_planta) === anterior)) seletor.value = anterior;
        seletor.disabled = !plantas.length;
      }
      lista.replaceChildren();
      for (const planta of plantas) {
        const item = document.createElement("article");
        item.className = "sensor-item";
        const info = document.createElement("div");
        info.className = "sensor-item-info";
        const nome = document.createElement("strong");
        nome.textContent = planta.areaOpera || "Planta";
        const detalhe = document.createElement("small");
        detalhe.textContent = [`ID: ${planta.id_planta}`, planta.setor, planta.cidade, planta.estado].filter(Boolean).join(" · ");
        info.append(nome, detalhe);
        const botoes = document.createElement("div");
        botoes.className = "acoes acoes-planta";
        const editar = document.createElement("button");
        editar.type = "button"; editar.className = "secundario"; editar.textContent = "Editar";
        editar.onclick = () => {
          plantaEditando = planta.id_planta;
          $("nomePlanta").value = planta.areaOpera || "";
          $("setorPlanta").value = planta.setor || "";
          $("cidadePlanta").value = planta.cidade || "";
          $("estadoPlanta").value = planta.estado || "";
          $("botaoPlanta").textContent = "Salvar alterações";
          limparMensagem("mensagemPlanta");
          $("nomePlanta").focus();
        };
        const excluir = document.createElement("button");
        excluir.type = "button"; excluir.className = "secundario"; excluir.textContent = "Excluir";
        excluir.onclick = async () => {
          if (!window.confirm(`Excluir ${planta.areaOpera || "esta planta"}?`)) return;
          excluir.disabled = true;
          try {
            await window.PulseMineAPI.delete(`/plantas/${planta.id_planta}`);
            if (plantaEditando === planta.id_planta) formPlanta.reset();
            mostrarMensagem("mensagemPlanta", "Planta excluída.", "sucesso");
            await carregarPlantas();
            await carregarSensores();
          } catch (erro) { mostrarMensagem("mensagemPlanta", erro.message, "erro"); }
          finally { excluir.disabled = false; }
        };
        botoes.append(editar, excluir);
        item.append(info, botoes);
        lista.append(item);
      }
      estado.textContent = `${plantas.length} planta(s) cadastrada(s).`;
      estado.className = "estado-sensores sucesso";
    } catch (erro) {
      plantas = [];
      lista.replaceChildren();
      for (const seletor of seletores) {
        seletor.replaceChildren(new Option("Não foi possível carregar plantas", ""));
        seletor.disabled = true;
      }
      estado.textContent = erro.message;
      estado.className = "estado-sensores erro";
    }
  }

  formPlanta.addEventListener("reset", () => {
    plantaEditando = null;
    $("botaoPlanta").textContent = "+ Cadastrar planta";
    limparMensagem("mensagemPlanta");
  });
  formPlanta.addEventListener("submit", async evento => {
    evento.preventDefault();
    const botao = $("botaoPlanta");
    botao.disabled = true;
    const dados = {
      areaOpera: $("nomePlanta").value.trim(),
      setor: $("setorPlanta").value.trim(),
      cidade: $("cidadePlanta").value.trim(),
      estado: $("estadoPlanta").value.trim()
    };
    try {
      const editando = plantaEditando;
      const resposta = editando
        ? await window.PulseMineAPI.put(`/plantas/${editando}`, dados)
        : await window.PulseMineAPI.post("/plantas", dados);
      formPlanta.reset();
      mostrarMensagem("mensagemPlanta", editando ? "Planta atualizada." : "Planta cadastrada com sucesso.", "sucesso");
      await carregarPlantas(resposta.data.id_planta);
      await carregarSensores();
    } catch (erro) { mostrarMensagem("mensagemPlanta", erro.message, "erro"); }
    finally { botao.disabled = false; }
  });

  function atualizarIndice(idSecao) {
    linksIndice.forEach((link) => {
      const selecionado = link.getAttribute("href") === `#${idSecao}`;

      link.classList.toggle("selecionado", selecionado);

      if (selecionado) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  linksIndice.forEach((link) => {
    link.addEventListener("click", () => {
      atualizarIndice(link.getAttribute("href").substring(1));
    });
  });

  if ("IntersectionObserver" in window) {
    const observador = new IntersectionObserver(
      (entradas) => {
        const visiveis = entradas
          .filter((entrada) => entrada.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visiveis.length) {
          atualizarIndice(visiveis[0].target.id);
        }
      },
      {
        rootMargin: "-15% 0px -65% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    secoes.forEach((secao) => observador.observe(secao));
  }

  function mostrarMensagem(id, texto, tipo) {
    const elemento = $(id);

    if (!elemento) return;

    elemento.textContent = texto;
    elemento.className = `mensagem-formulario ${tipo}`;
    elemento.hidden = false;
  }

  function limparMensagem(id) {
    const elemento = $(id);

    if (!elemento) return;

    elemento.textContent = "";
    elemento.hidden = true;
    elemento.className = "mensagem-formulario";
  }

  function obterIdPlanta(valor) {
    if (!valor) throw new Error("Selecione uma planta cadastrada.");

    const id = Number(valor);

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Informe um ID de planta válido.");
    }

    return id;
  }

  function validarResposta(resposta, mensagemPadrao) {
    if (resposta?.success === false) {
      throw new Error(resposta.message || resposta.mensagem || mensagemPadrao);
    }

    return resposta;
  }

  async function enviarFormulario({
    formulario,
    endpoint,
    dados,
    idMensagem,
    botaoTexto,
    mensagemSucesso,
  }) {
    const botao = formulario.querySelector('button[type="submit"]');

    const textoOriginal = botao.innerHTML;

    botao.disabled = true;
    botao.innerHTML = "Enviando...";
    limparMensagem(idMensagem);

    try {
      if (!window.PulseMineAPI) {
        throw new Error("O serviço de API não foi carregado.");
      }

      const resposta = await window.PulseMineAPI.post(endpoint, dados);

      validarResposta(resposta, "O servidor não confirmou o cadastro.");

      formulario.reset();

      mostrarMensagem(idMensagem, mensagemSucesso, "sucesso");

      return true;
    } catch (erro) {
      console.error(`Erro no cadastro ${botaoTexto}:`, erro);

      mostrarMensagem(
        idMensagem,
        `Não foi possível cadastrar. ${erro.message}`,
        "erro",
      );

      return false;
    } finally {
      botao.disabled = false;
      botao.innerHTML = textoOriginal;
    }
  }

  formEquipamento?.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    limparMensagem("mensagemEquipamento");

    const nome = $("nomeEquipamento").value.trim();
    const tipo = $("tipoEquipamento").value.trim();
    const status = $("statusEquipamento").value;

    if (!nome) {
      mostrarMensagem(
        "mensagemEquipamento",
        "Informe o nome do equipamento.",
        "erro",
      );

      $("nomeEquipamento").focus();
      return;
    }

    let idPlanta;

    try {
      idPlanta = obterIdPlanta($("plantaEquipamento").value.trim());
    } catch (erro) {
      mostrarMensagem("mensagemEquipamento", erro.message, "erro");
      return;
    }

    const dados = {
      nome_equipamento: nome,
      tipo: tipo || null,
      status_equi: status,
      id_planta_fk: idPlanta,
    };

    await enviarFormulario({
      formulario: formEquipamento,
      endpoint: "/equipamentos",
      dados,
      idMensagem: "mensagemEquipamento",
      botaoTexto: "equipamento",
      mensagemSucesso: "Equipamento cadastrado com sucesso.",
    });
  });

  formSensor?.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    limparMensagem("mensagemSensor");

    const tipoSensor = $("tipoSensor").value.trim();
    const situacao = $("situacaoSensor").value;

    if (!tipoSensor) {
      mostrarMensagem("mensagemSensor", "Informe o tipo do sensor.", "erro");

      $("tipoSensor").focus();
      return;
    }

    if (!["true", "false"].includes(situacao)) {
      mostrarMensagem(
        "mensagemSensor",
        "Selecione uma situação válida para o sensor.",
        "erro",
      );
      return;
    }

    let idPlanta;

    try {
      idPlanta = obterIdPlanta($("plantaSensor").value.trim());
    } catch (erro) {
      mostrarMensagem("mensagemSensor", erro.message, "erro");
      return;
    }

    const dados = {
      tipo_sensor: tipoSensor,
      situacao: situacao === "true",
      id_planta_fk: idPlanta,
    };

    const cadastrado = await enviarFormulario({
      formulario: formSensor,
      endpoint: "/sensores",
      dados,
      idMensagem: "mensagemSensor",
      botaoTexto: "sensor",
      mensagemSucesso: "Sensor cadastrado com sucesso.",
    });

    if (cadastrado) {
      carregarSensores();
    }
  });

  function mostrarEstadoSensor(texto, tipo = "") {
    if (!estadoSensores) return;

    estadoSensores.textContent = texto;
    estadoSensores.className = `estado-sensores ${tipo}`.trim();
  }

  function criarItemSensor(sensor) {
    const item = document.createElement("article");
    item.className = "sensor-item";

    const informacoes = document.createElement("div");
    informacoes.className = "sensor-item-info";

    const nome = document.createElement("strong");
    nome.textContent = sensor.nome_sensor || `Sensor ${sensor.id_sensor}`;

    const dispositivo = document.createElement("span");
    dispositivo.textContent = sensor.tipo_sensor
      ? `Tipo: ${sensor.tipo_sensor}`
      : "Tipo não informado";

    const descricao = document.createElement("small");
    const planta = plantas.find(p => Number(p.id_planta) === Number(sensor.id_planta_fk));
    descricao.textContent = `${sensor.situacao ? "Ativo" : "Inativo"} · ${planta?.areaOpera || (sensor.id_planta_fk ? "Planta " + sensor.id_planta_fk : "Sem planta")}`;

    informacoes.append(nome, dispositivo, descricao);

    const icone = document.createElement("i");
    icone.className = "fa-solid fa-microchip";
    icone.setAttribute("aria-hidden", "true");

    const acoes = document.createElement("div");
    acoes.className = "acoes acoes-planta";
    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "secundario";
    editar.textContent = "Editar";
    editar.onclick = () => {
      if (sensorEditando !== null) return;
      sensorEditando = sensor.id_sensor;
      const form = document.createElement("form");
      form.className = "edicao-sensor";
      const campos = document.createElement("div");
      campos.className = "campos";
      const nomeCampo = document.createElement("label");
      nomeCampo.textContent = "Nome do sensor";
      const entrada = document.createElement("input");
      entrada.type = "text";
      entrada.required = true;
      entrada.maxLength = 80;
      entrada.value = sensor.nome_sensor || `Sensor ${sensor.id_sensor}`;
      nomeCampo.append(entrada);
      const estadoCampo = document.createElement("label");
      estadoCampo.textContent = "Situação";
      const estado = document.createElement("select");
      estado.add(new Option("Ativo", "true"));
      estado.add(new Option("Inativo", "false"));
      estado.value = sensor.situacao ? "true" : "false";
      estadoCampo.append(estado);
      campos.append(nomeCampo, estadoCampo);
      const mensagem = document.createElement("p");
      mensagem.className = "mensagem-formulario erro";
      mensagem.hidden = true;
      mensagem.setAttribute("role", "status");
      const botoes = document.createElement("div");
      botoes.className = "acoes";
      const salvar = document.createElement("button");
      salvar.type = "submit"; salvar.className = "principal"; salvar.textContent = "Salvar";
      const cancelar = document.createElement("button");
      cancelar.type = "button"; cancelar.className = "secundario"; cancelar.textContent = "Cancelar";
      const excluir = document.createElement("button");
      excluir.type = "button"; excluir.className = "secundario excluir-sensor"; excluir.textContent = "Excluir";
      function ocupando(estado) { for (const botao of [salvar, cancelar, excluir]) botao.disabled = estado; }
      function falha(erro) { mensagem.textContent = erro.message; mensagem.hidden = false; }
      async function fechar() { sensorEditando = null; await carregarSensores(); }
      cancelar.onclick = fechar;
      form.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (!entrada.value.trim()) return falha(new Error("Informe o nome do sensor."));
        ocupando(true);
        try {
          await window.PulseMineSensoresService.atualizar(sensor.id_sensor, { nome_sensor: entrada.value.trim(), situacao: estado.value === "true" });
          await fechar();
          mostrarMensagem("mensagemEdicaoSensor", "Sensor atualizado.", "sucesso");
        } catch (erro) { falha(erro); }
        finally { ocupando(false); }
      });
      excluir.onclick = async () => {
        if (!window.confirm(`Excluir ${sensor.nome_sensor || `Sensor ${sensor.id_sensor}`}? O histórico existente será preservado.`)) return;
        ocupando(true);
        try {
          await window.PulseMineSensoresService.excluir(sensor.id_sensor);
          await fechar();
          mostrarMensagem("mensagemEdicaoSensor", "Sensor excluído da lista.", "sucesso");
        } catch (erro) { falha(erro); }
        finally { ocupando(false); }
      };
      botoes.append(cancelar, excluir, salvar);
      form.append(campos, mensagem, botoes);
      item.replaceChildren(form);
      limparMensagem("mensagemEdicaoSensor");
      entrada.focus();
    };
    acoes.append(editar, icone);
    item.append(informacoes, acoes);

    return item;
  }

  async function carregarSensores() {
    if (!listaSensores || carregandoSensores || sensorEditando !== null) return;

    carregandoSensores = true;
    listaSensores.replaceChildren();

    mostrarEstadoSensor("Carregando sensores...");

    try {
      if (!window.PulseMineSensoresService) {
        throw new Error("O serviço de sensores não foi carregado.");
      }

      const resposta = await window.PulseMineSensoresService.listar();
      if (resposta?.success === false) {
        throw new Error(resposta.message || "Não foi possível listar os sensores.");
      }
      const lista = Array.isArray(resposta) ? resposta : resposta?.data;
      if (!Array.isArray(lista)) {
        throw new Error("O servidor não retornou uma lista válida de sensores.");
      }

      if (lista.length === 0) {
        mostrarEstadoSensor(
          "Nenhum sensor cadastrado foi encontrado.",
        );
        return;
      }

      lista.forEach((sensor) => {
        listaSensores.appendChild(criarItemSensor(sensor));
      });

      mostrarEstadoSensor(
        `${lista.length} sensor(es) cadastrado(s) no sistema.`,
        "sucesso",
      );
    } catch (erro) {
      console.error("Erro ao carregar sensores:", erro);

      mostrarEstadoSensor(
        `Não foi possível carregar os sensores: ${erro.message}`,
        "erro",
      );
    } finally {
      carregandoSensores = false;
    }
  }

  formEquipamento?.addEventListener("reset", () => {
    limparMensagem("mensagemEquipamento");
  });

  formSensor?.addEventListener("reset", () => {
    limparMensagem("mensagemSensor");
  });

  async function carregarLimites() {
    try {
      const { data } = await window.PulseMineAPI.get("/configuracao");
      $("limiteAtencao").value = data.atencao;
      $("limiteCritico").value = data.critico;
      for (const id of ["limiteAtencao", "limiteCritico", "salvarLimites"]) $(id).disabled = false;
    } catch (erro) { mostrarMensagem("mensagemLimites", erro.message, "erro"); }
  }
  $("formLimites").addEventListener("submit", async evento => {
    evento.preventDefault();
    const atencao = Number($("limiteAtencao").value);
    const critico = Number($("limiteCritico").value);
    if (!(atencao > 0 && atencao <= 0.8 && critico > atencao && critico <= 1.5)) {
      return mostrarMensagem("mensagemLimites", "Atenção: até 0,80 g; crítico: até 1,50 g e maior que atenção.", "erro");
    }
    $("salvarLimites").disabled = true;
    try {
      await window.PulseMineAPI.put("/configuracao/limites", { atencao, critico });
      mostrarMensagem("mensagemLimites", "Limites salvos com sucesso.", "sucesso");
    } catch (erro) { mostrarMensagem("mensagemLimites", erro.message, "erro"); }
    finally { $("salvarLimites").disabled = false; }
  });
  async function carregarNotificacoes() {
    try {
      const { data } = await window.PulseMineAPI.get("/configuracao/notificacoes");
      $("emailNotificacoes").value = data.email || "";
      $("emailNotificacoes").disabled = false;
      $("avisosCriticos").value = String(Boolean(data.ativo));
      $("avisosCriticos").disabled = false;
      $("salvarNotificacoes").disabled = false;
      if (!data.configurado) mostrarMensagem("mensagemNotificacoes", "Gmail ainda não configurado no servidor.", "erro");
    } catch (erro) { mostrarMensagem("mensagemNotificacoes", erro.message, "erro"); }
  }
  $("formNotificacoes").addEventListener("submit", async evento => {
    evento.preventDefault();
    $("salvarNotificacoes").disabled = true;
    try {
      const email = $("emailNotificacoes").value.trim();
      const ativo = $("avisosCriticos").value === "true";
      if (ativo && !email) throw new Error("Informe o e-mail que receberá os avisos.");
      await window.PulseMineAPI.put("/configuracao/notificacoes", { ativo, email });
      mostrarMensagem("mensagemNotificacoes", "Preferências salvas.", "sucesso");
    } catch (erro) { mostrarMensagem("mensagemNotificacoes", erro.message, "erro"); }
    finally { $("salvarNotificacoes").disabled = false; }
  });
  carregarNotificacoes();
  carregarLimites();
  carregarPlantas().then(carregarSensores);

  window.setInterval(carregarSensores, 10000);
});
