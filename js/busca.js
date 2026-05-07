import { state } from "./state.js";
import { buscarAlimentosPorTexto } from "./alimentosIndex.js";
import { buscarProdutosOpenFoodPorNomeAmplo } from "./openFoodFactsService.js";
import { registrarProdutoExterno } from "./produtos.js";
import { atualizarStatusAudio } from "./utils.js";

export function prepararQuantidade(alimento, quantidade = "") {
  state.produtoSelecionado = alimento;
  const campoAlimento = document.getElementById("alimento");
  const campoQuantidade = document.getElementById("quantidade");

  if (campoAlimento) {
    campoAlimento.value = alimento.nome;
  }

  atualizarUnidadeExibida(alimento);

  if (campoQuantidade) {
    campoQuantidade.value = quantidade || "";
    campoQuantidade.focus();
  }

  atualizarStatusAudio(
    "Produto selecionado. Agora fale a quantidade em gramas ou digite no campo.",
  );
}

export function configurarAutocompleteCampo({
  inputId,
  sugestoesId,
  onSelecionar,
  itemExtraClass = "",
  statusSelecionado = "Produto selecionado. Agora informe a quantidade.",
}) {
  const input = document.getElementById(inputId);
  const caixa = document.getElementById(sugestoesId);

  if (!input || !caixa) return;

  let buscaAtual = 0;
  let timerBuscaExterna = null;

  function criarItemSugestao(item, origem = "local") {
    const div = document.createElement("div");
    div.className = ["sugestao-item", itemExtraClass].filter(Boolean).join(" ");

    const detalhes = [];
    if (item.marca) detalhes.push(item.marca);
    if (origem === "externo") detalhes.push("Open Food Facts");

    div.innerText = detalhes.length
      ? `${item.nome} - ${detalhes.join(" - ")}`
      : item.nome;

    div.onclick = async () => {
      let salvo = false;

      if (origem === "externo") {
        salvo = await registrarProdutoExterno(item);
      }

      await onSelecionar(item);

      if (origem === "externo") {
        atualizarStatusAudio(
          salvo
            ? `Produto cadastrado automaticamente: ${item.nome}. Agora informe a quantidade.`
            : `Produto selecionado: ${item.nome}. Agora informe a quantidade.`,
        );
      } else {
        atualizarStatusAudio(statusSelecionado);
      }

      caixa.innerHTML = "";
    };

    return div;
  }

  function criarItemMensagem(texto) {
    const div = document.createElement("div");
    div.className = ["sugestao-item", "sugestao-info", itemExtraClass]
      .filter(Boolean)
      .join(" ");
    div.innerText = texto;
    return div;
  }

  function criarItemBuscaOnline(texto, idBusca) {
    const div = document.createElement("div");
    div.className = ["sugestao-item", "sugestao-online", itemExtraClass]
      .filter(Boolean)
      .join(" ");
    div.innerText = `Buscar online por "${texto}"`;

    div.onclick = async () => {
      await buscarOnline(texto, idBusca, true);
    };

    return div;
  }

  function inserirNoTopo(item) {
    caixa.insertBefore(item, caixa.firstChild);
  }

  async function buscarOnline(texto, idBusca, manual = false) {
    if (idBusca !== buscaAtual) return;

    if (manual) {
      caixa.innerHTML = "";
    }

    const carregando = criarItemMensagem(`Buscando online por "${texto}"...`);
    inserirNoTopo(carregando);

    const externos = await buscarProdutosOpenFoodPorNomeAmplo(texto, 8);
    if (idBusca !== buscaAtual || input.value.toLowerCase().trim() !== texto) {
      return;
    }

    carregando.remove();

    if (!externos.length) {
      inserirNoTopo(
        criarItemMensagem(
          "Nenhum produto online encontrado agora. Tente pelo codigo de barras para maior precisao.",
        ),
      );
      atualizarStatusAudio(
        "Nao encontrei esse produto online agora. Tente usar o codigo de barras.",
      );
      return;
    }

    const nomesJaExibidos = new Set(
      Array.from(caixa.children).map((item) =>
        item.innerText.toLowerCase().trim(),
      ),
    );

    externos.forEach((item) => {
      const nomeSugestao = `${item.nome} - ${[
        item.marca,
        "Open Food Facts",
      ].filter(Boolean).join(" - ")}`.toLowerCase().trim();

      if (!nomesJaExibidos.has(nomeSugestao)) {
          inserirNoTopo(criarItemSugestao(item, "externo"));
          nomesJaExibidos.add(nomeSugestao);
        }
      });
  }

  function mostrarSugestoes() {
    const texto = input.value.toLowerCase().trim();
    const idBusca = ++buscaAtual;
    caixa.innerHTML = "";
    clearTimeout(timerBuscaExterna);

    if (texto.length < 2) return;

    if (texto.length >= 4) {
      caixa.appendChild(criarItemBuscaOnline(texto, idBusca));
    }

    const resultados = buscarAlimentosPorTexto(texto, 8);

    resultados.forEach((item) => {
      caixa.appendChild(criarItemSugestao(item));
    });

    if (texto.length < 4) return;

    timerBuscaExterna = setTimeout(async () => {
      const textoAtual = input.value.toLowerCase().trim();
      if (idBusca !== buscaAtual || textoAtual !== texto) return;

      await buscarOnline(texto, idBusca);
    }, 500);
  }

  input.addEventListener("input", mostrarSugestoes);

  input.addEventListener("focus", () => {
    if (input.value.trim().length >= 2) {
      mostrarSugestoes();
    }
  });

  return {
    limpar() {
      caixa.innerHTML = "";
      clearTimeout(timerBuscaExterna);
    },
    mostrarSugestoesPorTexto(texto) {
      input.value = texto;
      mostrarSugestoes();
    },
  };
}

export function configurarAutocomplete() {
  return configurarAutocompleteCampo({
    inputId: "alimento",
    sugestoesId: "sugestoes",
    onSelecionar: prepararQuantidade,
    statusSelecionado:
      "Produto selecionado. Agora fale a quantidade em gramas ou digite no campo.",
  });
}

export function atualizarUnidadeExibida(alimento) {
  const el = document.getElementById("unidadeAtual");
  if (!el) return;

  const unidade = alimento.unidade_base || "g";
  let textoUnidade = "(g)";

  if (unidade === "ml") {
    textoUnidade = "(ml)";
  } else if (unidade === "unidade") {
    textoUnidade = "(un)";
  }

  el.innerText = textoUnidade;
}
