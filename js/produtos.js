import {
  adicionarAlimentoAoIndice,
  buscarAlimentoPorNome,
  normalizarChave,
} from "./alimentosIndex.js";
import {
  buscarIndustrializadoPorCodigo,
  buscarIndustrializadoPorNome,
  salvarIndustrializado,
} from "./storage.js";
import { sincronizarProdutoIndustrializadoJson } from "./jsonSyncService.js";
import { detectarUnidade } from "./utils.js";

function criarIdProduto(produto) {
  const codigo = produto.codigo_barras ? String(produto.codigo_barras).trim() : "";
  return codigo || normalizarChave(produto.nome);
}

export async function registrarProdutoExterno(produto) {
  if (!produto || !produto.nome) return false;

  const nomeProduto = normalizarChave(produto.nome);
  const codigoProduto = produto.codigo_barras
    ? String(produto.codigo_barras).trim()
    : null;

  if (buscarAlimentoPorNome(nomeProduto)) {
    console.log("Produto já existe no banco interno:", produto.nome);
    return false;
  }

  const produtoPorNome = await buscarIndustrializadoPorNome(nomeProduto);
  const produtoPorCodigo = codigoProduto
    ? await buscarIndustrializadoPorCodigo(codigoProduto)
    : null;

  if (produtoPorNome || produtoPorCodigo) {
    await sincronizarProdutoIndustrializadoJson(produtoPorNome || produtoPorCodigo);
    console.log("Produto ja existe no IndexedDB:", produto.nome);
    return false;
  }

  const produtoPersistido = {
    ...produto,
    id: criarIdProduto(produto),
    nome_normalizado: nomeProduto,
    unidade_base: produto.unidade_base || detectarUnidade(produto),
    criado_em: new Date().toISOString(),
  };

  await salvarIndustrializado(produtoPersistido);
  adicionarAlimentoAoIndice(produtoPersistido);
  await sincronizarProdutoIndustrializadoJson(produtoPersistido);
  console.log("Produto salvo no IndexedDB:", produto.nome);
  return true;
}
