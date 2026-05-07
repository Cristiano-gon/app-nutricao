import { state } from "./state.js";
import { buscarAlimentoPorNome } from "./alimentosIndex.js";
import { buscarProdutoPorNome } from "./openFoodFactsService.js";
import { fecharModalEditarQuantidade } from "./modal.js";
import {
  calcularTotais,
  incluirItemCarrinho,
  redimensionarItemCarrinho,
  removerItemCarrinho,
} from "./calculos.js";
import { render } from "./render.js";
import { salvarCarrinho } from "./storage.js";
import { registrarProdutoExterno } from "./produtos.js";
import { sincronizarProdutoIndustrializadoJson } from "./jsonSyncService.js";
import { confirmarAcao, mostrarAviso, solicitarEntrada } from "./dialog.js";

export function renderizarCarrinho() {
  const totais = calcularTotais(state.carrinho);
  render(state.carrinho, totais);
}

export async function adicionarProdutoDireto(base, origem) {
  const refeicao = obterRefeicaoSelecionada();
  if (!refeicao) return;

  const quantidade = await solicitarEntrada({
    title: "Produto encontrado",
    message: `Origem: ${origem}\n${base.nome}\n\nDigite a quantidade (${base.unidade_base || "g"}):`,
    value: "100",
    type: "number",
    step: "0.1",
    min: "0.1",
  });

  if (!quantidade) return;

  const qtd = parseFloat(String(quantidade).replace(",", "."));

  if (!qtd || qtd <= 0) {
    await mostrarAviso("Quantidade inválida.");
    return;
  }

  await incluirNoCarrinho(base, qtd, refeicao);
}

export async function adicionar() {
  const nome = document.getElementById("alimento").value.toLowerCase().trim();
  const qtd = parseFloat(
    String(document.getElementById("quantidade").value).replace(",", "."),
  );
  const refeicao = obterRefeicaoSelecionada();

  let base = null;
  const baseDigitada = buscarAlimentoPorNome(nome);

  if (
    state.produtoSelecionado &&
    state.produtoSelecionado.nome.toLowerCase().trim() === nome
  ) {
    base = state.produtoSelecionado;
  } else {
    base = baseDigitada;
  }

  if (!base) {
    const confirmar = await confirmarAcao(
      "Alimento não encontrado localmente. Deseja buscar em uma fonte externa?",
    );

    if (confirmar) {
      base = await buscarProdutoPorNome(nome);

      if (base) {
        const salvo = await registrarProdutoExterno(base);

        if (salvo) {
          await mostrarAviso(`Produto encontrado na Open Food Facts e salvo: ${base.nome}`);
        } else {
          await mostrarAviso(`Produto encontrado na Open Food Facts: ${base.nome}`);
        }
      }
    }
  }

  if (!base) {
    await mostrarAviso("Escolha um alimento da lista ou busque um produto externo.");
    return;
  }

  if (!qtd || qtd <= 0) {
    await mostrarAviso("Digite uma quantidade válida.");
    return;
  }

  if (!refeicao) return;

  await incluirNoCarrinho(base, qtd, refeicao);
  limparCampos();
}

function obterRefeicaoSelecionada() {
  const refeicao = document.getElementById("refeicao")?.value || "";

  if (!refeicao) {
    mostrarAviso("Selecione a refeição antes de adicionar o alimento.");
    return "";
  }

  return refeicao;
}

async function incluirNoCarrinho(base, qtd, refeicao) {
  if (base?.grupo === "industrializados" || base?.fonte === "Open Food Facts") {
    await sincronizarProdutoIndustrializadoJson(base);
  }

  incluirItemCarrinho(state.carrinho, base, qtd, refeicao);
  await salvarCarrinho(state.carrinho);
  renderizarCarrinho();
}

export function limparCampos() {
  document.getElementById("alimento").value = "";
  document.getElementById("quantidade").value = "";
  document.getElementById("refeicao").value = "";
  state.produtoSelecionado = null;
  state.reconhecimentoTipo = null;

  const sugestoes = document.getElementById("sugestoes");
  if (sugestoes) sugestoes.innerHTML = "";

  const unidade = document.getElementById("unidadeAtual");
  if (unidade) unidade.innerText = "(g)";

  document.getElementById("alimento").focus();
}

export async function remover(index) {
  removerItemCarrinho(state.carrinho, index);
  await salvarCarrinho(state.carrinho);
  renderizarCarrinho();
}

export function editarQuantidadeItem(index) {
  const item = state.carrinho[index];
  if (!item) return;

  state.indexEditando = index;
  const modal = document.getElementById("modalEditarQuantidade");
  const modalNome = document.getElementById("modalEditarNome");
  const modalInput = document.getElementById("modalEditarQuantidadeInput");
  const modalUnidade = document.getElementById("modalEditarUnidade");

  if (modalNome) {
    modalNome.innerText = item.nome;
  }

  if (modalInput) {
    modalInput.value = item.qtd;
  }

  if (modalUnidade) {
    modalUnidade.innerText = item.unidade_base || "g";
  }

  if (modal) {
    modal.classList.add("show");
  }
}

export async function salvarEdicaoQuantidade() {
  if (state.indexEditando === null) return;

  const item = state.carrinho[state.indexEditando];
  const modalInput = document.getElementById("modalEditarQuantidadeInput");

  if (!item || !modalInput) return;

  const novoValor = parseFloat(String(modalInput.value).replace(",", "."));

  if (!novoValor || novoValor <= 0) {
    await mostrarAviso("Digite uma quantidade válida.");
    return;
  }

  redimensionarItemCarrinho(item, novoValor);
  await salvarCarrinho(state.carrinho);
  renderizarCarrinho();
  fecharModalEditarQuantidade();
}
