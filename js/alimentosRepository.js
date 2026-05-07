import { arquivos } from "./constants.js";
import { state } from "./state.js";
import {
  adicionarAlimentoAoIndice,
  buscarAlimentoPorCodigo,
  reconstruirIndiceAlimentos,
} from "./alimentosIndex.js";
import { listarIndustrializados } from "./storage.js";
import { detectarUnidade } from "./utils.js";

export async function carregarAlimentos() {
  state.alimentos = {};
  state.alimentosLista = [];
  state.alimentosPorCodigo = new Map();

  for (const arquivo of arquivos) {
    try {
      const resposta = await fetch(arquivo);

      if (!resposta.ok) {
        throw new Error(`Arquivo não encontrado: ${arquivo}`);
      }

      const dados = await resposta.json();

      dados.forEach((item) => {
        if (!item.nome) return;

        item.unidade_base = item.unidade_base || detectarUnidade(item);
        adicionarAlimentoAoIndice(item);
      });
    } catch (erro) {
      console.error("Erro ao carregar arquivo:", arquivo, erro);
    }
  }

  const industrializadosSalvos = await listarIndustrializados();

  industrializadosSalvos.forEach((item) => {
    if (!item.nome) return;

    item.unidade_base = item.unidade_base || detectarUnidade(item);
    adicionarAlimentoAoIndice(item);
  });

  reconstruirIndiceAlimentos();
  console.log("Alimentos carregados:", state.alimentos);
}

export function encontrarProdutoPorCodigo(codigo) {
  return buscarAlimentoPorCodigo(codigo);
}
