import { micros } from "./constants.js";
import { getEnergiaKcal, getMultiplicador, numero } from "./utils.js";

export function montarItemCarrinho(base, qtd, refeicao = "cafe_manha") {
  const mult = getMultiplicador(base, qtd);

  const novo = {
    kcal: getEnergiaKcal(base) * mult,
    nome: base.nome,
    qtd,
    refeicao,
    unidade_base: base.unidade_base || "g",
    carb: numero(base.carb) * mult,
    prot: numero(base.prot) * mult,
    gord: numero(base.gord) * mult,
  };

  micros.forEach((m) => {
    novo[m] = numero(base[m]) * mult;
  });

  return novo;
}

export function atualizarNutrientes(item, base, qtd) {
  const mult = getMultiplicador(base, qtd);

  item.kcal = numero(item.kcal) + getEnergiaKcal(base) * mult;
  item.carb = numero(item.carb) + numero(base.carb) * mult;
  item.prot = numero(item.prot) + numero(base.prot) * mult;
  item.gord = numero(item.gord) + numero(base.gord) * mult;

  micros.forEach((m) => {
    item[m] = numero(item[m]) + numero(base[m]) * mult;
  });
}

export function incluirItemCarrinho(carrinho, base, qtd, refeicao = "cafe_manha") {
  const existente = carrinho.find(
    (i) => i.nome === base.nome && (i.refeicao || "cafe_manha") === refeicao,
  );

  if (existente) {
    existente.qtd = numero(existente.qtd) + qtd;
    existente.refeicao = refeicao;
    atualizarNutrientes(existente, base, qtd);
    return carrinho;
  }

  carrinho.push(montarItemCarrinho(base, qtd, refeicao));
  return carrinho;
}

export function removerItemCarrinho(carrinho, index) {
  carrinho.splice(index, 1);
  return carrinho;
}

export function redimensionarItemCarrinho(item, novoValor) {
  const quantidadeAtual = numero(item.qtd);

  if (!quantidadeAtual) {
    item.qtd = novoValor;
    return item;
  }

  const fator = novoValor / quantidadeAtual;
  item.kcal = numero(item.kcal) * fator;
  item.carb = numero(item.carb) * fator;
  item.prot = numero(item.prot) * fator;
  item.gord = numero(item.gord) * fator;

  micros.forEach((m) => {
    item[m] = numero(item[m]) * fator;
  });

  item.qtd = novoValor;
  return item;
}

export function calcularTotais(carrinho) {
  const totais = {
    kcal: 0,
    carb: 0,
    prot: 0,
    gord: 0,
  };

  micros.forEach((m) => {
    totais[m] = 0;
  });

  carrinho.forEach((item) => {
    totais.kcal += numero(item.kcal);
    totais.carb += numero(item.carb);
    totais.prot += numero(item.prot);
    totais.gord += numero(item.gord);

    micros.forEach((m) => {
      totais[m] += numero(item[m]);
    });
  });

  return totais;
}

export function avaliarDistribuicao({ carb, prot, gord }) {
  const total = carb + prot + gord;

  if (total === 0) return "-";

  const pCarb = (carb / total) * 100;
  const pProt = (prot / total) * 100;
  const pGord = (gord / total) * 100;

  let texto = "";

  if (pProt < 15) texto += "Baixa proteína. ";
  if (pGord > 35) texto += "Alta gordura. ";
  if (pCarb > 60) texto += "Muito carboidrato. ";

  return texto || "-";
}
