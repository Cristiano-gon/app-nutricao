import {
  abrirScanner,
  buscarCodigoManual,
  confirmarCodigoManual,
  fecharModalCodigoManual,
  fecharScanner,
} from "../scanner.js";
import { registrarAcoes } from "./actions.js";

export function configurarScannerController() {
  configurarTecladoCodigoManual();
  registrarAcoesScanner();
}

function configurarTecladoCodigoManual() {
  const codigoInput = document.getElementById("codigoManualInput");

  if (!codigoInput) return;

  codigoInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      confirmarCodigoManual();
    }

    if (event.key === "Escape") {
      fecharModalCodigoManual();
    }
  });
}

function registrarAcoesScanner() {
  registrarAcoes({
    "abrir-scanner": () => abrirScanner(),
    "fechar-scanner": () => fecharScanner(),
    "codigo-manual": () => buscarCodigoManual(),
    "confirmar-codigo-manual": () => confirmarCodigoManual(),
    "fechar-modal-codigo": () => fecharModalCodigoManual(),
  });
}
