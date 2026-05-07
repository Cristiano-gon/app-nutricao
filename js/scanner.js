import { state } from "./state.js";
import { buscarAlimentoPorNome } from "./alimentosIndex.js";
import { encontrarProdutoPorCodigo } from "./alimentosRepository.js";
import { buscarProdutoExternoPorCodigo } from "./openFoodFactsService.js";
import { adicionarProdutoDireto } from "./carrinho.js";
import { registrarProdutoExterno } from "./produtos.js";
import { mostrarAviso } from "./dialog.js";
import { modalReceitaEstaAberto, preencherIngredienteReceita } from "./receitas.js";

function atualizarStatusScanner(texto) {
  const status = document.getElementById("scannerStatus");
  if (status) status.innerText = texto;
}

function usarProdutoEncontrado(produto, origem) {
  fecharScanner();

  if (modalReceitaEstaAberto()) {
    preencherIngredienteReceita(produto);
    return Promise.resolve();
  }

  return adicionarProdutoDireto(produto, origem);
}

function obterFormatosCodigoBarras() {
  if (typeof Html5QrcodeSupportedFormats === "undefined") return undefined;

  const formatos = [
    "EAN_13",
    "EAN_8",
    "UPC_A",
    "UPC_E",
    "UPC_EAN_EXTENSION",
    "CODE_128",
    "CODE_39",
    "CODE_93",
    "CODABAR",
    "ITF",
    "RSS_14",
    "RSS_EXPANDED",
  ];

  return formatos
    .map((formato) => Html5QrcodeSupportedFormats[formato])
    .filter((formato) => formato !== undefined);
}

function obterConfigScanner() {
  const config = {
    fps: 12,
    qrbox: {
      width: 320,
      height: 150,
    },
    aspectRatio: 1.777778,
    disableFlip: false,
  };

  const formatos = obterFormatosCodigoBarras();
  if (formatos?.length) {
    config.formatsToSupport = formatos;
  }

  return config;
}

export async function abrirScanner() {
  const area = document.getElementById("areaScanner");

  if (!area) {
    await mostrarAviso("Área do scanner não encontrada.");
    return;
  }

  if (typeof Html5Qrcode === "undefined") {
    await mostrarAviso("Biblioteca do scanner não carregou.");
    return;
  }

  state.codigoBarrasProcessando = false;
  atualizarStatusScanner("Aponte a câmera para o código de barras.");
  area.classList.add("show");

  if (state.html5QrCode) {
    state.html5QrCode
      .stop()
      .catch(() => {})
      .finally(() => iniciarScanner());
  } else {
    iniciarScanner();
  }
}

function iniciarScanner() {
  state.html5QrCode = new Html5Qrcode("videoScanner");

  state.html5QrCode
    .start(
      { facingMode: "environment" },
      obterConfigScanner(),
      async (codigoLido) => {
        await processarCodigoBarras(codigoLido);
      },
      () => {},
    )
    .catch((erro) => {
      console.error("Erro scanner:", erro);
      atualizarStatusScanner("Tentando abrir outra câmera...");
      iniciarScannerFallback();
    });
}

function iniciarScannerFallback() {
  state.html5QrCode = new Html5Qrcode("videoScanner");

  state.html5QrCode
    .start(
      { facingMode: "user" },
      obterConfigScanner(),
      async (codigoLido) => {
        await processarCodigoBarras(codigoLido);
      },
      () => {},
    )
    .catch((erro) => {
      console.error("Erro fallback:", erro);
      atualizarStatusScanner("Não foi possível abrir a câmera.");
      mostrarAviso("Não foi possível abrir a câmera.\n\nUse o código manual.");
    });
}

export function fecharScanner() {
  const area = document.getElementById("areaScanner");

  if (area) {
    area.classList.remove("show");
  }

  state.codigoBarrasProcessando = false;
  atualizarStatusScanner("");

  if (state.html5QrCode) {
    state.html5QrCode
      .stop()
      .then(() => {
        state.html5QrCode.clear();
        state.html5QrCode = null;
      })
      .catch(() => {
        state.html5QrCode = null;
      });
  }
}

export function buscarCodigoManual() {
  fecharScanner();

  const modal = document.getElementById("modalCodigoManual");
  const input = document.getElementById("codigoManualInput");

  if (modal) modal.classList.add("show");

  setTimeout(() => {
    if (input) {
      input.value = "";
      input.focus();
    }
  }, 100);
}

export function fecharModalCodigoManual() {
  const modal = document.getElementById("modalCodigoManual");

  if (modal) modal.classList.remove("show");
}

export async function confirmarCodigoManual() {
  const input = document.getElementById("codigoManualInput");

  if (!input) return;

  const codigo = input.value.trim();

  if (!codigo) {
    await mostrarAviso("Digite um código de barras.");
    return;
  }

  fecharModalCodigoManual();
  await processarCodigoBarras(codigo);
}

async function processarCodigoBarras(codigo) {
  const codigoLimpo = String(codigo).trim();

  if (state.codigoBarrasProcessando) return;
  state.codigoBarrasProcessando = true;

  if (!codigoLimpo) {
    state.codigoBarrasProcessando = false;
    await mostrarAviso("Código inválido.");
    return;
  }

  atualizarStatusScanner(`Código detectado: ${codigoLimpo}`);

  const produtoInterno = encontrarProdutoPorCodigo(codigoLimpo);

  if (produtoInterno) {
    await usarProdutoEncontrado(produtoInterno, "banco interno");
    return;
  }

  const produtoOpenFood = await buscarProdutoExternoPorCodigo(codigoLimpo);

  if (!produtoOpenFood) {
    fecharScanner();
    await mostrarAviso(
      "Produto não encontrado na Open Food Facts ou está sem tabela nutricional.\n\nVocê pode cadastrar esse produto manualmente no seu banco interno.",
    );
    return;
  }

  const salvo = await registrarProdutoExterno(produtoOpenFood);

  fecharScanner();

  if (salvo) {
    await usarProdutoEncontrado(produtoOpenFood, "Open Food Facts");
    return;
  }

  const produtoExistente =
    encontrarProdutoPorCodigo(codigoLimpo) ||
    buscarAlimentoPorNome(produtoOpenFood.nome) ||
    produtoOpenFood;

  await usarProdutoEncontrado(produtoExistente, "banco interno existente");
}
