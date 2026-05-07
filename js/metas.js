import { numero, setTexto } from "./utils.js";
import { confirmarAcao } from "./dialog.js";

const STORAGE_KEY = "configuracoesUsuario";

const configPadrao = {
  nome: "",
  sexo: "feminino",
  idade: 30,
  altura: 165,
  peso: 70,
  atividade: "sedentario",
  objetivo: "0",
  proteina: "padrao",
  foto: "",
};

const descricoesProteina = {
  padrao: "Distribuição proteica equilibrada para rotina ativa.",
  performance:
    "Maior ingestão proteica para melhorar recuperação muscular e desempenho físico.",
  preservacao: "Recomendado para déficit calórico e pessoas acima de 40 anos.",
  hipertrofia:
    "Maior suporte para construção muscular e recuperação pós treino.",
};

let metasAtuais = calcularMetas(configPadrao);
let configAtual = configPadrao;

export function configurarMetasUsuario() {
  const config = carregarConfiguracoes() || configPadrao;
  configAtual = config;
  metasAtuais = calcularMetas(config);
  preencherFormulario(carregarConfiguracoes());
  atualizarUsuarioTopo(carregarConfiguracoes());
  atualizarPainelMetas();
  atualizarAvaliacaoMacros();
  vincularEventos();
}

export function atualizarPainelMetas(totais = {}) {
  setTexto("meta-kcal-consumido", numero(totais.kcal).toFixed(0));
  setTexto("meta-carb-consumido", numero(totais.carb).toFixed(1));
  setTexto("meta-prot-consumido", numero(totais.prot).toFixed(1));
  setTexto("meta-gord-consumido", numero(totais.gord).toFixed(1));

  setTexto("meta-kcal", metasAtuais.kcal.toFixed(0));
  setTexto("meta-carb", metasAtuais.carb.toFixed(0));
  setTexto("meta-prot", metasAtuais.prot.toFixed(0));
  setTexto("meta-gord", metasAtuais.gord.toFixed(0));
  setTexto("macro-meta-kcal", metasAtuais.kcal.toFixed(0));
  setTexto("caloriasMetaResumo", `de ${metasAtuais.kcal.toFixed(0)} kcal`);
  setTexto("macro-meta-carb", metasAtuais.carb.toFixed(0));
  setTexto("macro-meta-prot", metasAtuais.prot.toFixed(0));
  setTexto("macro-meta-gord", metasAtuais.gord.toFixed(0));
  setTexto("macro-meta-fibra", formatarMeta(metasAtuais.micros.fibra));

  Object.entries(metasAtuais.micros).forEach(([id, valor]) => {
    setTexto(`meta-${id}`, formatarMeta(valor));
  });

  atualizarBarrasMicronutrientes();
}

function vincularEventos() {
  document
    .getElementById("btnConfiguracoes")
    ?.addEventListener("click", abrirConfiguracoes);
  document
    .getElementById("fecharConfiguracoes")
    ?.addEventListener("click", fecharConfiguracoes);
  document
    .getElementById("formConfiguracoes")
    ?.addEventListener("submit", salvarConfiguracoes);
  document
    .getElementById("btnLimparConfiguracoes")
    ?.addEventListener("click", limparConfiguracoes);
  document
    .getElementById("configFoto")
    ?.addEventListener("change", visualizarFotoSelecionada);
  document
    .getElementById("configAtividade")
    ?.addEventListener("change", atualizarCampoProteina);
  document
    .getElementById("configProteina")
    ?.addEventListener("change", atualizarDescricaoProteina);

  document
    .getElementById("modalConfiguracoes")
    ?.addEventListener("click", (event) => {
      if (event.target.id === "modalConfiguracoes") {
        fecharConfiguracoes();
      }
    });
}

function abrirConfiguracoes() {
  const config = carregarConfiguracoes();
  preencherFormulario(config);
  limparResultado();
  document.getElementById("modalConfiguracoes")?.classList.add("show");
}

function fecharConfiguracoes() {
  document.getElementById("modalConfiguracoes")?.classList.remove("show");
}

async function salvarConfiguracoes(event) {
  event.preventDefault();

  const config = await lerFormulario();

  if (!config.idade || !config.altura || !config.peso) {
    mostrarMensagemResultado(
      "Preencha idade, altura e peso para calcular suas metas.",
    );
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  configAtual = config;
  metasAtuais = calcularMetas(config);
  atualizarUsuarioTopo(config);
  atualizarPainelMetas();
  atualizarAvaliacaoMacros();
  mostrarResultado(metasAtuais);
  fecharConfiguracoes();
}

async function limparConfiguracoes() {
  const podeLimpar = await confirmarAcao(
    "Isso apagará o cadastro pessoal salvo neste app para você preencher outro usuário. As refeições registradas não serão apagadas.",
    "Iniciar novo usuário?",
  );

  if (!podeLimpar) return;

  localStorage.removeItem(STORAGE_KEY);
  configAtual = configPadrao;
  metasAtuais = calcularMetas(configPadrao);
  preencherFormulario(null);
  atualizarUsuarioTopo(null);
  atualizarPainelMetas();
  atualizarAvaliacaoMacros();
  mostrarMensagemResultado(
    "Pronto. Preencha os dados do novo usuário e salve para atualizar o diário.",
  );
}

function carregarConfiguracoes() {
  try {
    const salvas = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return salvas ? { ...configPadrao, ...salvas } : null;
  } catch {
    return null;
  }
}

function preencherFormulario(config) {
  setValor("configNome", config?.nome || "");
  setValor("configSexo", config?.sexo || "");
  setValor("configIdade", config?.idade || "");
  setValor("configAltura", config?.altura || "");
  setValor("configPeso", config?.peso || "");
  setValor("configAtividade", config?.atividade || "");
  setValor("configObjetivo", config?.objetivo || "");
  setValor("configProteina", config?.proteina || "padrao");
  setValor("configFoto", "");
  atualizarCampoProteina();
}

function atualizarUsuarioTopo(config) {
  const container = document.getElementById("usuarioTopo");
  const nomeEl = document.getElementById("usuarioNomeTopo");
  const avatar = document.getElementById("usuarioAvatar");
  const foto = document.getElementById("usuarioFotoTopo");
  const nome = config?.nome?.trim();

  if (!container || !nomeEl || !avatar || !foto) return;

  if (!nome) {
    container.hidden = true;
    nomeEl.innerText = "";
    avatar.innerText = "U";
    avatar.hidden = false;
    foto.hidden = true;
    foto.removeAttribute("src");
    return;
  }

  nomeEl.innerText = nome;
  avatar.innerText = obterIniciais(nome);
  if (config?.foto) {
    foto.src = config.foto;
    foto.hidden = false;
    avatar.hidden = true;
  } else {
    foto.hidden = true;
    foto.removeAttribute("src");
    avatar.hidden = false;
  }
  container.hidden = false;
}

function obterIniciais(nome) {
  const partes = nome.split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] || "U";
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return `${primeira}${ultima}`.toUpperCase();
}

async function lerFormulario() {
  const configAtual = carregarConfiguracoes();
  const fotoInput = document.getElementById("configFoto");
  const fotoArquivo = fotoInput?.files?.[0];

  return {
    nome: document.getElementById("configNome")?.value.trim() || "",
    sexo: document.getElementById("configSexo")?.value || configPadrao.sexo,
    idade: numero(document.getElementById("configIdade")?.value),
    altura: numero(document.getElementById("configAltura")?.value),
    peso: numero(document.getElementById("configPeso")?.value),
    atividade:
      document.getElementById("configAtividade")?.value ||
      configPadrao.atividade,
    objetivo:
      document.getElementById("configObjetivo")?.value || configPadrao.objetivo,
    proteina:
      document.getElementById("configProteina")?.value || configPadrao.proteina,
    foto: fotoArquivo
      ? await lerFotoComoDataUrl(fotoArquivo)
      : configAtual?.foto || "",
  };
}

function atualizarCampoProteina() {
  const atividade = document.getElementById("configAtividade");
  const campoProteina = document.getElementById("campoProteina");

  if (!atividade || !campoProteina) return;

  const valor = atividade.value;

  if (valor === "ativo" || valor === "muito_ativo") {
    campoProteina.classList.remove("hidden");
  } else {
    campoProteina.classList.add("hidden");
    setValor("configProteina", "padrao");
  }

  atualizarDescricaoProteina();
}

function atualizarDescricaoProteina() {
  const estrategiaProteina =
    document.getElementById("configProteina")?.value || "padrao";
  const descricaoProteina = document.getElementById("descricaoProteina");

  if (descricaoProteina) {
    descricaoProteina.innerText =
      descricoesProteina[estrategiaProteina] || descricoesProteina.padrao;
  }
}

export function atualizarAvaliacaoMacros() {
  const avaliacaoTexto = document.getElementById("avaliacaoTexto");

  if (!avaliacaoTexto) return;

  avaliacaoTexto.textContent = gerarExplicacaoMacros({
    estrategiaNutricional: parseFloat(configAtual.objetivo),
    atividadeFisica: configAtual.atividade,
    estrategiaProteica: configAtual.proteina || "padrao",
    caloriasMeta: metasAtuais.kcal,
    carboidratos: metasAtuais.carb,
    proteinas: metasAtuais.prot,
    gorduras: metasAtuais.gord,
  });
}

export function atualizarBarrasMicronutrientes() {
  document.querySelectorAll(".micros-list .nutrient-row").forEach((row) => {
    const consumidoEl = row.querySelector("strong span");
    const metaEl = row.querySelector("em span");

    const consumido = numero(consumidoEl?.innerText);
    const meta = numero(metaEl?.innerText);

    let barra = row.querySelector(".micro-progress span");

    if (!barra) {
      const trilho = document.createElement("div");

      barra = document.createElement("span");

      trilho.className = "micro-progress";

      trilho.appendChild(barra);

      row.appendChild(trilho);
    }

    const percentual = meta ? Math.min((consumido / meta) * 100, 100) : 0;

    barra.style.width = `${percentual}%`;

    /* CORES DINÂMICAS */

    if (percentual < 40) {
      /* vermelho = longe da meta */
      barra.style.background = "#d98792";
    } else if (percentual < 80) {
      /* amarelo = no meio */
      barra.style.background = "#d7b45a";
    } else {
      /* verde = próximo/atingiu */
      barra.style.background = "#75a987";
    }
  });
}

export function gerarExplicacaoMacros({
  estrategiaNutricional,
  atividadeFisica,
  estrategiaProteica,
  caloriasMeta,
  carboidratos,
  proteinas,
  gorduras,
}) {
  const estrategia = Number.isNaN(estrategiaNutricional)
    ? 0
    : estrategiaNutricional;
  const mensagens = [
    `Meta calculada em ${caloriasMeta.toFixed(0)} kcal, com ${carboidratos.toFixed(0)} g de carboidratos, ${proteinas.toFixed(0)} g de proteínas e ${gorduras.toFixed(0)} g de gorduras.`,
  ];

  if (estrategia < 0) {
    mensagens.push("Meta em déficit calórico para favorecer perda de gordura.");
  }

  if (estrategia === 0) {
    mensagens.push("Meta em manutenção para preservar o peso atual.");
  }

  if (estrategia > 0) {
    mensagens.push("Meta em superávit calórico para favorecer ganho de massa.");
  }

  if (atividadeFisica === "ativo" || atividadeFisica === "muito_ativo") {
    mensagens.push(
      "Como você é ativo, os macros foram ajustados pensando em recuperação e desempenho.",
    );
  }

  if (estrategiaProteica === "performance") {
    mensagens.push(
      "A proteína foi elevada para melhorar recuperação muscular e suporte aos treinos.",
    );
  }

  if (estrategiaProteica === "preservacao") {
    mensagens.push(
      "A proteína foi priorizada para preservar massa muscular durante o déficit.",
    );
  }

  if (estrategiaProteica === "hipertrofia") {
    mensagens.push(
      "A proteína foi aumentada para dar maior suporte à hipertrofia e recuperação pós-treino.",
    );
  }

  if (estrategiaProteica === "padrao") {
    mensagens.push(
      "A proteína foi calculada em nível equilibrado para uma rotina ativa.",
    );
  }

  if (
    carboidratos < 150 &&
    (atividadeFisica === "ativo" || atividadeFisica === "muito_ativo")
  ) {
    mensagens.push(
      "Atenção: carboidratos muito baixos podem reduzir energia nos treinos.",
    );
  }

  if (gorduras < 50) {
    mensagens.push(
      "Atenção: gorduras muito baixas podem prejudicar saciedade e equilíbrio hormonal.",
    );
  }

  return mensagens.join(" ");
}

async function visualizarFotoSelecionada() {
  const configAtual = carregarConfiguracoes();
  const fotoInput = document.getElementById("configFoto");
  const fotoArquivo = fotoInput?.files?.[0];

  if (!fotoArquivo) return;

  const foto = await lerFotoComoDataUrl(fotoArquivo);
  atualizarUsuarioTopo({
    ...configAtual,
    nome:
      document.getElementById("configNome")?.value.trim() ||
      configAtual?.nome ||
      "",
    foto,
  });
}

function lerFotoComoDataUrl(arquivo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(arquivo);
  });
}

function calcularMetas(config) {
  const gastoDiario = calcularEer(config);
  const estrategia = parseFloat(config.objetivo);
  const caloriasMeta =
    gastoDiario + gastoDiario * (Number.isNaN(estrategia) ? 0 : estrategia);
  const kcal = Math.max(1200, caloriasMeta);
  const percentuais = obterPercentuaisMacros();
  const prot = calcularProteinas(config);
  const kcalProteina = prot * 4;
  const kcalGord = kcal * percentuais.gord;
  const kcalCarb = Math.max(kcal - kcalProteina - kcalGord, 0);

  return {
    kcal,
    carb: kcalCarb / 4,
    prot,
    gord: kcalGord / 9,
    micros: calcularMicros(config, kcal),
  };
}

function calcularProteinas(config) {
  const estrategiaProteina = config.proteina || "padrao";

  let proteinaPorKg = 1.4;

  if (estrategiaProteina === "performance") {
    proteinaPorKg = 1.8;
  }

  if (estrategiaProteina === "preservacao") {
    proteinaPorKg = 2.0;
  }

  if (estrategiaProteina === "hipertrofia") {
    proteinaPorKg = 2.2;
  }

  return numero(config.peso) * proteinaPorKg;
}

function calcularEer({ sexo, idade, altura, peso, atividade }) {
  const alturaMetros = altura / 100;
  const paMasculino = {
    sedentario: 1,
    pouco_ativo: 1.12,
    ativo: 1.27,
    muito_ativo: 1.54,
  };
  const paFeminino = {
    sedentario: 1,
    pouco_ativo: 1.14,
    ativo: 1.27,
    muito_ativo: 1.45,
  };

  if (sexo === "masculino") {
    const pa = paMasculino[atividade] || 1;
    return 864 - 9.72 * idade + pa * (14.2 * peso + 503 * alturaMetros);
  }

  const pa = paFeminino[atividade] || 1;
  return 387 - 7.31 * idade + pa * (10.9 * peso + 660.7 * alturaMetros);
}

function obterPercentuaisMacros() {
  return { carb: 0.5, gord: 0.3 };
}

function calcularMicros({ sexo, idade }, kcal) {
  const masculino = sexo === "masculino";
  const acima50 = idade > 50;
  const calcio = idade > 70 || (!masculino && acima50) ? 1200 : 1000;

  return {
    fibra: masculino ? (acima50 ? 30 : 38) : acima50 ? 21 : 25,
    calcio,
    magnesio: masculino ? (acima50 ? 420 : 400) : acima50 ? 320 : 310,
    manganes: masculino ? 2.3 : 1.8,
    fosforo: 700,
    ferro: masculino || acima50 ? 8 : 18,
    sodio: 2300,
    potassio: masculino ? 3400 : 2600,
    cobre: 0.9,
    zinco: masculino ? 11 : 8,
    tiamina: masculino ? 1.2 : 1.1,
    riboflavina: masculino ? 1.3 : 1.1,
    piridoxina: acima50 ? (masculino ? 1.7 : 1.5) : 1.3,
    niacina: masculino ? 16 : 14,
    vitamina_c: masculino ? 90 : 75,
    retinol: masculino ? 900 : 700,
    acidos_graxos_saturados: (kcal * 0.1) / 9,
    omega3: masculino ? 1.6 : 1.1,
    omega6: masculino ? (acima50 ? 14 : 17) : acima50 ? 11 : 12,
  };
}

function mostrarResultado(metas) {
  mostrarMensagemResultado(
    `Meta calculada: ${metas.kcal.toFixed(0)} kcal | Carb ${metas.carb.toFixed(0)} g | Proteína ${metas.prot.toFixed(0)} g | Gord ${metas.gord.toFixed(0)} g`,
  );
}

function mostrarMensagemResultado(texto) {
  const resultado = document.getElementById("configResultado");
  if (!resultado) return;

  resultado.innerText = texto;
}

function limparResultado() {
  mostrarMensagemResultado("");
}

function setValor(id, valor) {
  const el = document.getElementById(id);
  if (el) el.value = valor;
}

function formatarMeta(valor) {
  if (valor >= 100) return valor.toFixed(0);
  if (valor >= 10) return valor.toFixed(1);
  return valor.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

