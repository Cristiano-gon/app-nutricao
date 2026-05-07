import {
  adicionarAlimentoAoIndice,
  buscarAlimentoPorNome,
  removerAlimentoDoIndice,
} from "./alimentosIndex.js";
import { configurarAutocompleteCampo, prepararQuantidade } from "./busca.js";
import { calcularTotais, montarItemCarrinho } from "./calculos.js";
import { micros } from "./constants.js";
import { confirmarAcao, mostrarAviso } from "./dialog.js";
import { getMultiplicador, numero, atualizarStatusAudio } from "./utils.js";

const STORAGE_KEY = "receitas";

let receitas = [];
let receitaAtual = criarReceitaVazia();
let ingredienteSelecionado = null;
let autocompleteReceita = null;

export function configurarReceitas() {
  receitas = carregarReceitas();
  receitas.forEach((receita) =>
    adicionarAlimentoAoIndice(montarAlimentoReceita(receita)),
  );
  preencherSelectReceitas();
  vincularEventosReceita();
  configurarAutocompleteReceita();
  renderizarReceitaAtual();
}

function vincularEventosReceita() {
  document
    .getElementById("btnNovaReceita")
    ?.addEventListener("click", () => abrirModalReceita());
  document
    .getElementById("fecharModalReceita")
    ?.addEventListener("click", fecharModalReceita);
  document
    .getElementById("btnAdicionarIngrediente")
    ?.addEventListener("click", adicionarIngredienteReceita);
  document
    .getElementById("btnSalvarReceita")
    ?.addEventListener("click", () => salvarReceitaAtual());
  document
    .getElementById("btnSalvarUsarReceita")
    ?.addEventListener("click", () => salvarReceitaAtual({ usarPorcao: true }));
  document
    .getElementById("selectReceitas")
    ?.addEventListener("change", selecionarReceita);
  document
    .getElementById("btnEditarReceita")
    ?.addEventListener("click", editarReceitaSelecionada);
  document
    .getElementById("btnExcluirReceita")
    ?.addEventListener("click", excluirReceitaSelecionada);
  document
    .getElementById("quantidadeUsoReceita")
    ?.addEventListener("input", renderizarReceitaAtual);
}

export function configurarAutocompleteReceita() {
  if (autocompleteReceita) return autocompleteReceita;

  autocompleteReceita = configurarAutocompleteCampo({
    inputId: "alimentoReceita",
    sugestoesId: "sugestoesReceita",
    itemExtraClass: "sugestao-receita-item",
    onSelecionar: preencherIngredienteReceita,
    statusSelecionado:
      "Ingrediente selecionado para a receita. Agora fale ou digite a quantidade.",
  });

  return autocompleteReceita;
}

function criarReceitaVazia() {
  return {
    id: "",
    nome: "",
    ingredientes: [],
    peso_total: 0,
    energia_kcal: 0,
    prot: 0,
    carb: 0,
    gord: 0,
  };
}

function carregarReceitas() {
  try {
    const salvas = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(salvas) ? salvas : [];
  } catch (erro) {
    console.error("Erro ao carregar receitas:", erro);
    return [];
  }
}

function persistirReceitas() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(receitas));
}

function abrirModalReceita(receita = null) {
  receitaAtual = receita
    ? clonarReceita(receita)
    : criarReceitaVazia();
  ingredienteSelecionado = null;

  limparCamposReceita();
  setValor("nomeReceita", receitaAtual.nome);
  atualizarTextosModalReceita();
  renderizarReceitaAtual();

  const modal = document.getElementById("modalReceita");

  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("show");
  }

  configurarAutocompleteReceita();

  document.getElementById("alimentoReceita")?.focus();
}

function fecharModalReceita() {
  document.getElementById("modalReceita")?.classList.remove("show");
}

function clonarReceita(receita) {
  return JSON.parse(JSON.stringify(receita));
}

function atualizarTextosModalReceita() {
  const editando = Boolean(receitaAtual.id);
  const titulo = document.getElementById("tituloModalReceita");
  const salvar = document.getElementById("btnSalvarReceita");

  if (titulo) titulo.innerText = editando ? "Editar Receita" : "Nova Receita";
  if (salvar) salvar.innerText = editando ? "Salvar alteracoes" : "Salvar receita";
}

function limparCamposReceita() {
  setValor("nomeReceita", "");
  setValor("alimentoReceita", "");
  setValor("quantidadeReceita", "");
  setValor("quantidadeUsoReceita", "");

  const sugestoes = document.getElementById("sugestoesReceita");
  if (sugestoes) sugestoes.innerHTML = "";
}

function setValor(id, valor) {
  const el = document.getElementById(id);
  if (el) el.value = valor;
}

export function preencherIngredienteReceita(alimento) {
  ingredienteSelecionado = alimento;
  setValor("alimentoReceita", alimento.nome);

  const sugestoes = document.getElementById("sugestoesReceita");
  if (sugestoes) sugestoes.innerHTML = "";

  const quantidade = document.getElementById("quantidadeReceita");
  if (quantidade) {
    quantidade.value = "";
    quantidade.focus();
  }

  atualizarStatusAudio(
    "Ingrediente selecionado para a receita. Agora fale ou digite a quantidade.",
  );
}

export function modalReceitaEstaAberto() {
  return (
    document.getElementById("modalReceita")?.classList.contains("show") || false
  );
}

export async function mostrarSugestoesReceitaPorTexto(texto) {
  ingredienteSelecionado = null;

  if (autocompleteReceita) {
    autocompleteReceita.mostrarSugestoesPorTexto(texto);
    return;
  }

  const campo = document.getElementById("alimentoReceita");
  if (campo) {
    campo.value = texto;
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

async function adicionarIngredienteReceita() {
  const nome = document.getElementById("alimentoReceita")?.value.trim() || "";
  const qtd = parseFloat(
    String(document.getElementById("quantidadeReceita")?.value || "").replace(
      ",",
      ".",
    ),
  );
  const nomeNormalizado = nome.toLowerCase().trim();
  const base =
    ingredienteSelecionado?.nome?.toLowerCase().trim() === nomeNormalizado
      ? ingredienteSelecionado
      : buscarAlimentoPorNome(nome);

  if (!base) {
    await mostrarAviso("Escolha um ingrediente da lista.");
    return;
  }

  if (!qtd || qtd <= 0) {
    await mostrarAviso("Digite uma quantidade valida.");
    return;
  }

  receitaAtual.ingredientes.push({
    ...montarItemCarrinho(base, qtd),
    base_nome: base.nome,
    peso_receita: getMultiplicador(base, qtd) * 100,
  });

  ingredienteSelecionado = null;
  setValor("alimentoReceita", "");
  setValor("quantidadeReceita", "");

  const sugestoes = document.getElementById("sugestoesReceita");
  if (sugestoes) sugestoes.innerHTML = "";

  document.getElementById("alimentoReceita")?.focus();
  renderizarReceitaAtual();
}

function renderizarReceitaAtual() {
  const lista = document.getElementById("listaIngredientes");
  const totaisEl = document.getElementById("totaisReceita");
  const porcaoEl = document.getElementById("porcaoTabelaReceita");

  atualizarTotaisReceita();

  if (lista) {
    lista.innerHTML = "";

    if (!receitaAtual.ingredientes.length) {
      lista.innerHTML =
        '<p class="receita-vazia">Nenhum ingrediente adicionado.</p>';
    } else {
      receitaAtual.ingredientes.forEach((ingrediente, index) => {
        const item = document.createElement("div");
        const conteudo = document.createElement("div");
        const nome = document.createElement("strong");
        const detalhes = document.createElement("span");

        item.className = "ingrediente-receita";
        nome.innerText = ingrediente.nome;
        detalhes.innerText = `${formatarNumero(ingrediente.qtd)} ${
          ingrediente.unidade_base || "g"
        } - ${formatarNumero(ingrediente.kcal)} kcal`;
        conteudo.append(nome, detalhes);

        const remover = document.createElement("button");
        remover.type = "button";
        remover.innerText = "Remover";
        remover.addEventListener("click", () => {
          receitaAtual.ingredientes.splice(index, 1);
          renderizarReceitaAtual();
        });

        item.append(conteudo, remover);
        lista.appendChild(item);
      });
    }
  }

  if (totaisEl) {
    totaisEl.innerHTML = montarTabelaNutricionalReceita();
  }

  if (porcaoEl) {
    const porcao = obterPorcaoTabelaReceita();
    const total = numero(receitaAtual.peso_total);
    porcaoEl.innerText = total
      ? `Porcao: ${formatarNumero(porcao)} g de ${formatarNumero(total)} g`
      : "Porcao: 0 g";
  }
}

function obterPorcaoTabelaReceita() {
  const porcaoUso = parseFloat(
    String(document.getElementById("quantidadeUsoReceita")?.value || "").replace(
      ",",
      ".",
    ),
  );

  return porcaoUso > 0 ? porcaoUso : numero(receitaAtual.peso_total);
}

function montarTabelaNutricionalReceita() {
  const pesoTotal = numero(receitaAtual.peso_total);
  const porcao = obterPorcaoTabelaReceita();
  const fator = pesoTotal > 0 ? porcao / pesoTotal : 0;

  const linhas = [
    ["Valor energetico", numero(receitaAtual.energia_kcal) * fator, "kcal"],
    ["Carboidratos", numero(receitaAtual.carb) * fator, "g"],
    ["Acucares totais", numero(receitaAtual.acucares_totais) * fator, "g"],
    ["Acucares adicionados", numero(receitaAtual.acucares_adicionados) * fator, "g"],
    ["Proteinas", numero(receitaAtual.prot) * fator, "g"],
    ["Gorduras totais", numero(receitaAtual.gord) * fator, "g"],
    [
      "Gorduras saturadas",
      numero(receitaAtual.acidos_graxos_saturados) * fator,
      "g",
    ],
    ["Gorduras trans", numero(receitaAtual.gordura_trans) * fator, "g"],
    ["Fibra alimentar", numero(receitaAtual.fibra) * fator, "g"],
    ["Sodio", numero(receitaAtual.sodio) * fator, "mg"],
  ];

  const linhasHtml = linhas
    .map(
      ([nome, valor, unidade]) => `
        <tr>
          <td>${nome}</td>
          <td>${formatarNumero(valor)} ${unidade}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <table class="tabela-nutricional-receita">
      <thead>
        <tr>
          <th>Quantidade por porcao</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${linhasHtml}
      </tbody>
    </table>
  `;
}

function atualizarTotaisReceita() {
  const totais = calcularTotais(receitaAtual.ingredientes);

  receitaAtual.peso_total = receitaAtual.ingredientes.reduce(
    (total, item) => total + (numero(item.peso_receita) || numero(item.qtd)),
    0,
  );
  receitaAtual.energia_kcal = totais.kcal;
  receitaAtual.carb = totais.carb;
  receitaAtual.prot = totais.prot;
  receitaAtual.gord = totais.gord;

  micros.forEach((micro) => {
    receitaAtual[micro] = totais[micro];
  });
}

async function salvarReceitaAtual({ usarPorcao = false } = {}) {
  const nome = document.getElementById("nomeReceita")?.value.trim() || "";
  const porcaoUso = parseFloat(
    String(document.getElementById("quantidadeUsoReceita")?.value || "").replace(
      ",",
      ".",
    ),
  );

  if (!nome) {
    await mostrarAviso("Digite o nome da receita.");
    return;
  }

  if (!receitaAtual.ingredientes.length) {
    await mostrarAviso("Adicione pelo menos um ingrediente.");
    return;
  }

  if (usarPorcao && (!porcaoUso || porcaoUso <= 0)) {
    await mostrarAviso("Digite a porcao que voce quer usar no diario.");
    return;
  }

  atualizarTotaisReceita();

  const receitaSalva = {
    ...receitaAtual,
    id: receitaAtual.id || `receita-${Date.now()}`,
    nome,
    atualizado_em: new Date().toISOString(),
  };

  const indicePorId = receitas.findIndex(
    (receita) => receita.id === receitaSalva.id,
  );
  const indiceExistente =
    indicePorId >= 0
      ? indicePorId
      : receitas.findIndex(
          (receita) =>
            receita.nome.toLowerCase().trim() === nome.toLowerCase().trim(),
        );

  if (indiceExistente >= 0) {
    if (receitas[indiceExistente].nome !== receitaSalva.nome) {
      removerAlimentoDoIndice(receitas[indiceExistente].nome);
    }
    receitas[indiceExistente] = receitaSalva;
  } else {
    receitas.push(receitaSalva);
  }

  persistirReceitas();
  adicionarAlimentoAoIndice(montarAlimentoReceita(receitaSalva));
  preencherSelectReceitas(receitaSalva.id);
  fecharModalReceita();

  if (usarPorcao) {
    prepararQuantidade(montarAlimentoReceita(receitaSalva), porcaoUso);
    atualizarStatusAudio(
      `Receita salva: ${receitaSalva.nome}. Porcao de ${formatarNumero(
        porcaoUso,
      )} g pronta para escolher a refeicao e adicionar.`,
    );
    return receitaSalva;
  }

  atualizarStatusAudio(`Receita salva: ${receitaSalva.nome}.`);
  return receitaSalva;
}

function preencherSelectReceitas(valorSelecionado = "") {
  const select = document.getElementById("selectReceitas");
  if (!select) return;

  select.innerHTML = '<option value="">Selecione uma receita</option>';

  receitas.forEach((receita) => {
    const option = document.createElement("option");
    option.value = receita.id;
    option.innerText = receita.nome;
    select.appendChild(option);
  });

  select.value = valorSelecionado;
  atualizarAcoesReceita();
}

function selecionarReceita(event) {
  atualizarAcoesReceita();

  const receita = receitas.find((item) => item.id === event.target.value);
  if (!receita) return;

  prepararQuantidade(montarAlimentoReceita(receita));
}

function obterReceitaSelecionada() {
  const id = document.getElementById("selectReceitas")?.value;
  return receitas.find((item) => item.id === id) || null;
}

function atualizarAcoesReceita() {
  const selecionada = Boolean(obterReceitaSelecionada());

  document.getElementById("btnEditarReceita")?.toggleAttribute("disabled", !selecionada);
  document.getElementById("btnExcluirReceita")?.toggleAttribute("disabled", !selecionada);
}

async function editarReceitaSelecionada() {
  const receita = obterReceitaSelecionada();

  if (!receita) {
    await mostrarAviso("Selecione uma receita para editar.");
    return;
  }

  abrirModalReceita(receita);
}

async function excluirReceitaSelecionada() {
  const receita = obterReceitaSelecionada();

  if (!receita) {
    await mostrarAviso("Selecione uma receita para excluir.");
    return;
  }

  const confirmar = await confirmarAcao(
    `Deseja excluir a receita "${receita.nome}"?`,
    "Excluir receita",
  );

  if (!confirmar) return;

  receitas = receitas.filter((item) => item.id !== receita.id);
  removerAlimentoDoIndice(receita.nome);
  persistirReceitas();
  preencherSelectReceitas();
  atualizarStatusAudio(`Receita excluida: ${receita.nome}.`);
}

function montarAlimentoReceita(receita) {
  const pesoTotal = Math.max(numero(receita.peso_total), 1);
  const fator = 100 / pesoTotal;
  const alimento = {
    id: receita.id,
    nome: receita.nome,
    grupo: "receitas",
    fonte: "Minhas receitas",
    unidade_base: "g",
    peso_total: receita.peso_total,
    ingredientes: receita.ingredientes,
    energia_kcal: numero(receita.energia_kcal) * fator,
    kcal: numero(receita.energia_kcal) * fator,
    carb: numero(receita.carb) * fator,
    prot: numero(receita.prot) * fator,
    gord: numero(receita.gord) * fator,
  };

  micros.forEach((micro) => {
    alimento[micro] = numero(receita[micro]) * fator;
  });

  return alimento;
}

function formatarNumero(valor) {
  return numero(valor).toFixed(1);
}
