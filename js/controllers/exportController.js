import { exportarIndustrializados } from "../exportacao.js";
import { registrarAcoes } from "./actions.js";

export function configurarExportController() {
  registrarAcoes({
    "exportar-industrializados": () => exportarIndustrializados(),
  });
}
