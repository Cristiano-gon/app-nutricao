import {
  editarQuantidadeItem,
  remover,
  salvarEdicaoQuantidade,
} from "../carrinho.js";
import { registrarAcoes } from "./actions.js";

export function configurarCarrinhoController() {
  registrarAcoes({
    "editar-quantidade": (elemento) => {
      editarQuantidadeItem(Number(elemento.dataset.index));
    },
    "salvar-edicao-quantidade": () => salvarEdicaoQuantidade(),
    "remover-item": (elemento) => remover(Number(elemento.dataset.index)),
  });
}
