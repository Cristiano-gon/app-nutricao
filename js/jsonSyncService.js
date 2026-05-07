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

export async function sincronizarProdutoIndustrializadoJson(produto) {
  if (!produto?.nome) return false;

  try {
    const resposta = await fetch("/api/produtos-industrializados", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(limparProdutoParaJson(produto)),
    });

    if (!resposta.ok) {
      console.warn("Nao foi possivel sincronizar produto no JSON:", resposta.status);
      return false;
    }

    const resultado = await resposta.json();
    return Boolean(resultado?.ok);
  } catch (erro) {
    console.warn("Servidor local sem rota para salvar no JSON:", erro);
    return false;
  }
}
