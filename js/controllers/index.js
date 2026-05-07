import { configurarDelegacaoAcoes } from "./actions.js";
import { configurarCarrinhoController } from "./carrinhoController.js";
import { configurarExportController } from "./exportController.js";
import { configurarFormularioController } from "./formController.js";
import { configurarModalController } from "./modalController.js";
import { configurarScannerController } from "./scannerController.js";

export function configurarControllers() {
  configurarFormularioController();
  configurarScannerController();
  configurarModalController();
  configurarCarrinhoController();
  configurarExportController();
  configurarDelegacaoAcoes();
}
