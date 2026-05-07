const handlers = new Map();

export function registrarAcoes(acoes) {
  Object.entries(acoes).forEach(([nome, handler]) => {
    handlers.set(nome, handler);
  });
}

export function configurarDelegacaoAcoes(root = document) {
  root.addEventListener("click", (event) => {
    const acionador = event.target.closest("[data-action]");
    if (!acionador) return;

    const handler = handlers.get(acionador.dataset.action);
    if (!handler) return;

    Promise.resolve(handler(acionador, event)).catch((erro) => {
      console.error("Erro ao executar ação da interface:", erro);
    });
  });
}
