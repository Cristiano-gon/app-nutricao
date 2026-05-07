import { micros } from "./constants.js";
import {
  atualizarAvaliacaoMacros,
  atualizarBarrasMicronutrientes,
  atualizarPainelMetas,
} from "./metas.js";
import { numero, setTexto } from "./utils.js";

let grafico = null;
let totalGrafico = 0;

export function render(carrinho, totais) {
  renderLista(carrinho);
  atualizarUI(totais);
}

function renderLista(carrinho) {
  const tabelas = document.querySelectorAll("table[data-refeicao]");

  if (!tabelas.length) return;

  tabelas.forEach((tabela) => {
    const refeicao = tabela.dataset.refeicao;
    const tbody = tabela.querySelector("tbody");
    const itensRefeicao = carrinho
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => (item.refeicao || "cafe_manha") === refeicao);

    if (!tbody) return;

    tbody.innerHTML = itensRefeicao
      .map(({ item, index }) => renderLinhaItem(item, index))
      .join("");
    atualizarTotalRefeicao(refeicao, itensRefeicao);
  });
}

function atualizarTotalRefeicao(refeicao, itensRefeicao) {
  const totalEl = document.getElementById(`total-${refeicao}`);
  const total = itensRefeicao.reduce(
    (soma, { item }) => soma + numero(item.kcal),
    0,
  );

  if (totalEl) totalEl.innerText = `${Math.round(total)} kcal`;
}

function renderLinhaItem(item, index) {
  const totalItem = numero(item.carb) + numero(item.prot) + numero(item.gord);
  const pctCarb = totalItem ? (numero(item.carb) / totalItem) * 100 : 0;
  const pctProt = totalItem ? (numero(item.prot) / totalItem) * 100 : 0;
  const pctGord = totalItem ? (numero(item.gord) / totalItem) * 100 : 0;

  return `
        <tr>
          <td>${numero(item.kcal).toFixed(2)}</td>

          <td data-action="abrir-modal-nutricional" data-index="${index}" style="cursor:pointer;">
            ${item.nome}
          </td>

          <td>
            <div class="item-quantidade-top">
              <strong>${item.qtd} ${item.unidade_base || "g"}</strong>
              <button class="btn-mini" data-action="editar-quantidade" data-index="${index}" title="Editar quantidade">
                Editar
              </button>
            </div>
            <div class="macro-barra">
              <div class="barra-carb" style="width:${pctCarb}%"></div>
              <div class="barra-prot" style="width:${pctProt}%"></div>
              <div class="barra-gord" style="width:${pctGord}%"></div>
            </div>
          </td>

          <td><button data-action="remover-item" data-index="${index}">X</button></td>
        </tr>
      `;
}

function atualizarUI(totais) {
  setTexto("caloriasConsumidasResumo", `${Math.round(totais.kcal)} kcal`);
  setTexto("carb", totais.carb.toFixed(1));
  setTexto("prot", totais.prot.toFixed(1));
  setTexto("gord", totais.gord.toFixed(1));
  setTexto("meta-kcal-consumido", totais.kcal.toFixed(0));
  setTexto("meta-carb-consumido", totais.carb.toFixed(1));
  setTexto("meta-prot-consumido", totais.prot.toFixed(1));
  setTexto("meta-gord-consumido", totais.gord.toFixed(1));
  atualizarPainelMetas(totais);
  atualizarAvaliacaoMacros();

  micros.forEach((m) => {
    const elemento = document.getElementById(m);

    if (elemento) {
      elemento.innerText = totais[m].toFixed(2);
    }
  });
  atualizarBarrasMicronutrientes();

  atualizarGrafico(totais);
  atualizarBarrasResumo(totais);
}

function atualizarBarrasResumo(totais) {
  atualizarBarra("barraResumoCarb", totais.carb, "macro-meta-carb");
  atualizarBarra("barraResumoProt", totais.prot, "macro-meta-prot");
  atualizarBarra("barraResumoGord", totais.gord, "macro-meta-gord");
}

function atualizarBarra(idBarra, valor, idMeta) {
  const barra = document.getElementById(idBarra);
  const meta = numero(document.getElementById(idMeta)?.innerText);

  if (!barra || !meta) return;

  barra.style.width = `${Math.min((numero(valor) / meta) * 100, 100)}%`;
}

function atualizarGrafico({ carb, prot, gord }) {
  const canvas = document.getElementById("graficoMacros");

  if (!canvas || typeof Chart === "undefined") return;

  totalGrafico = carb + prot + gord;

  if (!grafico) {
    grafico = criarGrafico(canvas);
  }

  grafico.data.datasets[0].data = [carb, prot, gord];
  grafico.update();
}

function criarGrafico(canvas) {
  const ctx = canvas.getContext("2d");
  const pluginsGrafico =
    typeof ChartDataLabels !== "undefined" ? [ChartDataLabels] : [];

  return new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Carboidratos", "Proteínas", "Gorduras"],
      datasets: [
        {
          data: [0, 0, 0],
          backgroundColor: ["#6F9DCC", "#D98792", "#D7B45A"],
          borderColor: "#ffffff",
          borderWidth: 0,
          hoverOffset: 2,
        },
      ],
    },
    options: {
      cutout: "52%",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        datalabels: {
          formatter: (value) => {
            if (!totalGrafico || !value) return "";
            return ((value / totalGrafico) * 100).toFixed(1) + "%";
          },
          color: "#f8fafc",
          font: { weight: "600", size: 11 },
        },
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.label || "";
              const value = context.parsed || 0;
              return `${label}: ${value.toFixed(1)} g`;
            },
          },
        },
      },
    },
    plugins: pluginsGrafico,
  });
}

