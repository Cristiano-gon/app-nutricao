import {
  abrirModalMacros,
  abrirModalNutricional,
  fecharModalEditarQuantidade,
  fecharModalMacros,
  fecharModalNutricional,
} from "../modal.js";
import { registrarAcoes } from "./actions.js";

export function configurarModalController() {
  configurarGraficoMacros();
  configurarFechamentoPorBackdrop();
  registrarAcoesModais();
}

function configurarGraficoMacros() {
  const graficoCanvas = document.getElementById("graficoMacros");

  if (!graficoCanvas) return;

  graficoCanvas.addEventListener("click", () => {
    abrirModalMacros();
  });
}

function configurarFechamentoPorBackdrop() {
  const modalMacros = document.getElementById("modalMacros");

  if (modalMacros) {
    modalMacros.addEventListener("click", (event) => {
      if (event.target.id === "modalMacros") {
        fecharModalMacros();
      }
    });
  }

  const modalNutricional = document.getElementById("modalNutricional");

  if (modalNutricional) {
    modalNutricional.addEventListener("click", (event) => {
      if (event.target.id === "modalNutricional") {
        fecharModalNutricional();
      }
    });
  }
}

function registrarAcoesModais() {
  registrarAcoes({
    "abrir-modal-nutricional": (elemento) => {
      abrirModalNutricional(Number(elemento.dataset.index));
    },
    "fechar-modal-nutricional": () => fecharModalNutricional(),
    "fechar-modal-editar": () => fecharModalEditarQuantidade(),
    "fechar-modal-macros": () => fecharModalMacros(),
  });
}
