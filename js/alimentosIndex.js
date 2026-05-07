import { state } from "./state.js";

export function normalizarChave(texto) {
  return String(texto || "").toLowerCase().trim();
}

export function normalizarBusca(texto) {
  return normalizarChave(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function adicionarAlimentoAoIndice(alimento) {
  if (!alimento?.nome) return;

  const nomeNormalizado = normalizarChave(alimento.nome);
  alimento.nome_normalizado_busca = normalizarBusca(alimento.nome);
  state.alimentos[nomeNormalizado] = alimento;

  const indiceExistente = state.alimentosLista.findIndex(
    (item) => normalizarChave(item.nome) === nomeNormalizado,
  );

  if (indiceExistente >= 0) {
    state.alimentosLista[indiceExistente] = alimento;
  } else {
    state.alimentosLista.push(alimento);
  }

  if (alimento.codigo_barras) {
    state.alimentosPorCodigo.set(String(alimento.codigo_barras).trim(), alimento);
  }
}

export function removerAlimentoDoIndice(nome) {
  const nomeNormalizado = normalizarChave(nome);
  if (!nomeNormalizado) return;

  delete state.alimentos[nomeNormalizado];
  state.alimentosLista = state.alimentosLista.filter(
    (item) => normalizarChave(item.nome) !== nomeNormalizado,
  );
}

export function reconstruirIndiceAlimentos() {
  state.alimentosLista = Object.values(state.alimentos).map((alimento) => {
    alimento.nome_normalizado_busca = normalizarBusca(alimento.nome);
    return alimento;
  });

  state.alimentosPorCodigo = new Map();

  state.alimentosLista.forEach((alimento) => {
    if (alimento.codigo_barras) {
      state.alimentosPorCodigo.set(String(alimento.codigo_barras).trim(), alimento);
    }
  });
}

export function buscarAlimentoPorNome(nome) {
  return state.alimentos[normalizarChave(nome)] || null;
}

export function buscarAlimentoPorCodigo(codigo) {
  return state.alimentosPorCodigo.get(String(codigo || "").trim()) || null;
}

export function buscarAlimentosPorTexto(texto, limite = 10) {
  const busca = normalizarBusca(texto);
  if (!busca) return [];

  const resultados = [];

  for (const alimento of state.alimentosLista) {
    if (alimento.nome_normalizado_busca.includes(busca)) {
      resultados.push(alimento);
      if (resultados.length >= limite) break;
    }
  }

  return resultados;
}

export function buscarAlimentosPorTermos(texto, limite = 8) {
  const termos = normalizarBusca(texto).split(/\s+|,|\//).filter(Boolean);
  if (!termos.length) return [];

  let resultados = state.alimentosLista.filter((item) =>
    termos.every((termo) => item.nome_normalizado_busca.includes(termo)),
  );

  if (!resultados.length) {
    resultados = state.alimentosLista.filter((item) =>
      termos.some((termo) => item.nome_normalizado_busca.includes(termo)),
    );
  }

  return resultados.slice(0, limite);
}
