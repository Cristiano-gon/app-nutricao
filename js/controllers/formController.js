import { configurarAutocomplete } from "../busca.js";
import { adicionar } from "../carrinho.js";
import {
  iniciarReconhecimento,
  iniciarReconhecimentoReceita,
} from "../voz.js";
import { registrarAcoes } from "./actions.js";

export function configurarFormularioController() {
  configurarAutocomplete();
  configurarSubmitAlimentos();
  configurarFechamentoSugestoes();
  configurarBotoesVoz();
  registrarAcoesFormulario();
}

function configurarSubmitAlimentos() {
  const formAlimentos = document.getElementById("formAlimentos");

  if (!formAlimentos) return;

  formAlimentos.addEventListener("submit", async (event) => {
    event.preventDefault();
    await adicionar();
  });
}

function configurarFechamentoSugestoes() {
  document.addEventListener("click", (event) => {
    const campo = document.getElementById("alimento");
    const caixa = document.getElementById("sugestoes");

    if (
      campo &&
      caixa &&
      !campo.contains(event.target) &&
      !caixa.contains(event.target)
    ) {
      caixa.innerHTML = "";
    }
  });

  const campoAlimento = document.getElementById("alimento");

  if (!campoAlimento) return;

  campoAlimento.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const sugestoes = document.getElementById("sugestoes");
      if (sugestoes) sugestoes.innerHTML = "";
    }
  });
}

function registrarAcoesFormulario() {
  registrarAcoes({
    "voz-produto": () => iniciarReconhecimento("produto"),
    "voz-quantidade": () => iniciarReconhecimento("quantidade"),
    "voz-ingrediente-receita": () => iniciarReconhecimento("ingrediente-receita"),
    "voz-quantidade-receita": () => iniciarReconhecimento("quantidade-receita"),
    "voz-receita": () => iniciarReconhecimentoReceita(),
  });
}

function configurarBotoesVoz() {
  const botoes = [
    ["botaoAudio", () => iniciarReconhecimento("produto")],
    ["botaoAudioQuantidade", () => iniciarReconhecimento("quantidade")],
    ["botaoAudioIngredienteReceita", () => iniciarReconhecimento("ingrediente-receita")],
    ["botaoAudioQuantidadeReceita", () => iniciarReconhecimento("quantidade-receita")],
    ["botaoAudioReceita", () => iniciarReconhecimentoReceita()],
  ];

  botoes.forEach(([id, handler]) => {
    const botao = document.getElementById(id);
    if (!botao) return;

    botao.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      handler();
    });
  });
}
