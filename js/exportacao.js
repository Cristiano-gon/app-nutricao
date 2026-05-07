import { mostrarAviso } from "./dialog.js";
import { listarIndustrializados } from "./storage.js";

const CAMPOS_INTERNOS = new Set([
  "id",
  "nome_normalizado",
  "nome_normalizado_busca",
  "criado_em",
]);

function limparProdutoParaJson(produto) {
  return Object.fromEntries(
    Object.entries(produto)
      .filter(([campo]) => !CAMPOS_INTERNOS.has(campo))
      .filter(([, valor]) => valor !== undefined),
  );
}

function nomeArquivoExportacao() {
  const data = new Date().toISOString().slice(0, 10);
  return `produtos_industrializados_exportados_${data}.json`;
}

function baixarJson(nomeArquivo, dados) {
  const conteudo = `${JSON.stringify(dados, null, 2)}\n`;
  const blob = new Blob([conteudo], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function exportarIndustrializados() {
  const produtos = await listarIndustrializados();

  if (!produtos.length) {
    await mostrarAviso(
      "Nenhum produto industrializado cadastrado no navegador para exportar.",
      "Exportar industrializados",
    );
    return;
  }

  const produtosExportados = produtos
    .map(limparProdutoParaJson)
    .sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || "")));

  baixarJson(nomeArquivoExportacao(), produtosExportados);

  await mostrarAviso(
    `${produtosExportados.length} produto(s) exportado(s). Depois voce pode incorporar esse JSON ao arquivo base.`,
    "Exportar industrializados",
  );
}
