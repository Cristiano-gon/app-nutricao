let dialogPromise = null;

function getDialogElements() {
  return {
    modal: document.getElementById("appDialog"),
    title: document.getElementById("appDialogTitle"),
    message: document.getElementById("appDialogMessage"),
    input: document.getElementById("appDialogInput"),
    cancel: document.getElementById("appDialogCancel"),
    confirm: document.getElementById("appDialogConfirm"),
  };
}

function fecharDialog(resultado) {
  const { modal, input } = getDialogElements();

  if (modal) modal.classList.remove("show");
  if (input) input.value = "";

  if (dialogPromise) {
    dialogPromise.resolve(resultado);
    dialogPromise = null;
  }
}

function abrirDialog({ title, message, input = null, confirmText, cancelText }) {
  const elements = getDialogElements();

  if (!elements.modal) {
    return Promise.resolve(input ? null : true);
  }

  elements.title.innerText = title || "Aviso";
  elements.message.innerText = message || "";
  elements.confirm.innerText = confirmText || "OK";

  if (cancelText) {
    elements.cancel.innerText = cancelText;
    elements.cancel.style.display = "";
  } else {
    elements.cancel.style.display = "none";
  }

  if (input) {
    elements.input.type = input.type || "text";
    elements.input.placeholder = input.placeholder || "";
    elements.input.value = input.value || "";
    elements.input.step = input.step || "";
    elements.input.min = input.min || "";
    elements.input.style.display = "";
  } else {
    elements.input.style.display = "none";
    elements.input.value = "";
  }

  elements.modal.classList.add("show");

  setTimeout(() => {
    if (input) {
      elements.input.focus();
      elements.input.select();
    } else {
      elements.confirm.focus();
    }
  }, 0);

  return new Promise((resolve) => {
    dialogPromise = { resolve, input: Boolean(input) };
  });
}

export function configurarDialog() {
  const { modal, input, cancel, confirm } = getDialogElements();

  if (!modal || !cancel || !confirm) return;

  cancel.addEventListener("click", () => fecharDialog(null));

  confirm.addEventListener("click", () => {
    fecharDialog(input.style.display === "none" ? true : input.value);
  });

  modal.addEventListener("click", (event) => {
    if (event.target === modal) fecharDialog(null);
  });

  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") fecharDialog(null);

    if (event.key === "Enter") {
      event.preventDefault();
      fecharDialog(input.style.display === "none" ? true : input.value);
    }
  });
}

export function mostrarAviso(message, title = "Aviso") {
  return abrirDialog({
    title,
    message,
    confirmText: "OK",
  });
}

export function confirmarAcao(message, title = "Confirmar") {
  return abrirDialog({
    title,
    message,
    confirmText: "Confirmar",
    cancelText: "Cancelar",
  });
}

export function solicitarEntrada({
  title = "Informar valor",
  message = "",
  value = "",
  type = "text",
  placeholder = "",
  step = "",
  min = "",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
} = {}) {
  return abrirDialog({
    title,
    message,
    confirmText,
    cancelText,
    input: { value, type, placeholder, step, min },
  });
}
