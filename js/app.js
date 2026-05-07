import { carregarAlimentos } from "./alimentosRepository.js";
import { renderizarCarrinho } from "./carrinho.js";
import { configurarControllers } from "./controllers/index.js";
import { configurarDialog } from "./dialog.js";
import { configurarMetasUsuario } from "./metas.js";
import { configurarReceitas } from "./receitas.js";
import { state } from "./state.js";
import {
  listarCarrinho,
  obterDataSelecionada,
  salvarDataSelecionada,
} from "./storage.js";

function formatarDataTopo(dataISO) {
  const [ano, mes, dia] = dataISO.split("-");

  const data = new Date(Number(ano), Number(mes) - 1, Number(dia));

  const formatado = data.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return formatado.charAt(0).toUpperCase() + formatado.slice(1);
}

function mudarDia(dataISO, dias) {
  const [ano, mes, dia] = dataISO.split("-");

  const data = new Date(Number(ano), Number(mes) - 1, Number(dia));

  data.setDate(data.getDate() + dias);

  const novoAno = data.getFullYear();
  const novoMes = String(data.getMonth() + 1).padStart(2, "0");
  const novoDia = String(data.getDate()).padStart(2, "0");

  return `${novoAno}-${novoMes}-${novoDia}`;
}

async function carregarDia(dataISO) {
  salvarDataSelecionada(dataISO);

  const dataHoje = document.getElementById("dataHoje");

  if (dataHoje) {
    dataHoje.textContent = formatarDataTopo(dataISO);
  }

  state.carrinho = await listarCarrinho(dataISO);

  renderizarCarrinho();
}

document.addEventListener("DOMContentLoaded", async () => {
  configurarDialog();
  configurarMetasUsuario();

  await carregarAlimentos();

  configurarControllers();
  configurarReceitas();

  const dataInicial = obterDataSelecionada();

  await carregarDia(dataInicial);

  const btnDiaAnterior = document.getElementById("btnDiaAnterior");
  const btnProximoDia = document.getElementById("btnProximoDia");

  if (btnDiaAnterior) {
    btnDiaAnterior.addEventListener("click", async () => {
      const dataAtual = obterDataSelecionada();
      const novaData = mudarDia(dataAtual, -1);

      await carregarDia(novaData);
    });
  }

  if (btnProximoDia) {
    btnProximoDia.addEventListener("click", async () => {
      const dataAtual = obterDataSelecionada();
      const novaData = mudarDia(dataAtual, 1);

      await carregarDia(novaData);
    });
  }

  const toggleTema = document.getElementById("toggleTema");

  if (toggleTema) {
    const temaSalvo = localStorage.getItem("tema");

    if (temaSalvo === "dark") {
      document.body.classList.add("dark-mode");
      toggleTema.textContent = "☀️";
    }

    toggleTema.addEventListener("click", () => {
      document.body.classList.toggle("dark-mode");

      const darkAtivo = document.body.classList.contains("dark-mode");

      localStorage.setItem("tema", darkAtivo ? "dark" : "light");

      toggleTema.textContent = darkAtivo ? "☀️" : "🌙";
    });
  }
});
