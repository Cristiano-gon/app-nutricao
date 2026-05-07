import { pesosMedios } from "./constants.js";

export function numero(valor) {
  return Number(valor) || 0;
}

export function detectarUnidade(alimento) {
  const nome = (alimento.nome || "").toLowerCase();
  const grupo = (alimento.grupo || "").toLowerCase();

  if (
    grupo.includes("bebidas") ||
    nome.includes("suco") ||
    nome.includes("refrigerante") ||
    nome.includes("água") ||
    nome.includes("agua") ||
    nome.includes("leite") ||
    nome.includes("iogurte") ||
    nome.includes("bebida") ||
    nome.includes("cafe") ||
    nome.includes("café")
  ) {
    return "ml";
  }

  if (
    nome === "ovo" ||
    nome === "banana" ||
    nome === "maçã" ||
    nome === "maca" ||
    nome === "pão" ||
    nome === "pao"
  ) {
    return "unidade";
  }

  return "g";
}

export function getEnergiaKcal(base) {
  return (
    numero(base.energia_kcal) ||
    numero(base.kcal) ||
    numero(base["energy-kcal_100g"]) ||
    numero(base["energy-kcal"]) ||
    0
  );
}

export function getMultiplicador(base, qtd) {
  const unidade = base.unidade_base || "g";

  if (unidade === "unidade") {
    const nome = base.nome.toLowerCase();
    const peso = pesosMedios[nome] || 100;
    return (qtd * peso) / 100;
  }

  return qtd / 100;
}

export function setTexto(id, valor) {
  const el = document.getElementById(id);
  if (el) el.innerText = valor;
}

export function atualizarStatusAudio(texto) {
  const status = document.getElementById("audioStatus");
  if (status) status.innerText = texto;
}
