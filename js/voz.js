import { state } from "./state.js";
import {
  buscarAlimentosPorTermos,
  normalizarBusca,
} from "./alimentosIndex.js";
import { buscarProdutoPorNome } from "./openFoodFactsService.js";
import { prepararQuantidade } from "./busca.js";
import { registrarProdutoExterno } from "./produtos.js";
import { mostrarAviso } from "./dialog.js";
import { atualizarStatusAudio } from "./utils.js";
import {
  mostrarSugestoesReceitaPorTexto,
  preencherIngredienteReceita,
} from "./receitas.js";

export function pararReconhecimento() {
  if (state.reconhecimentoVoz) {
    state.reconhecimentoVoz.stop();
  }
}

function obterMensagemErroAudio(erro) {
  const mensagens = {
    "not-allowed": "Permita o uso do microfone no navegador e tente novamente.",
    "service-not-allowed": "O navegador bloqueou o reconhecimento de voz nesta pagina.",
    "no-speech": "Nao ouvi nada. Toque no microfone e fale novamente.",
    "audio-capture": "Nao encontrei um microfone disponivel.",
    network: "Falha de rede no reconhecimento de voz. Tente novamente.",
    aborted: "Reconhecimento de voz interrompido.",
  };

  return mensagens[erro] || "Erro no reconhecimento. Tente novamente.";
}

function extrairQuantidadeDeTexto(texto) {
  if (!texto) return null;

  const limpa = texto.toLowerCase().replace(/[,\.]/g, ".");
  const numeroMatch = limpa.match(/(\d+(?:\.\d+)?)/);

  if (numeroMatch) {
    return parseFloat(numeroMatch[0]);
  }

  const palavras = {
    zero: 0,
    um: 1,
    dois: 2,
    tres: 3,
    três: 3,
    quatro: 4,
    cinco: 5,
    seis: 6,
    sete: 7,
    oito: 8,
    nove: 9,
    dez: 10,
    quinze: 15,
    vinte: 20,
    cinquenta: 50,
    cem: 100,
    duzentos: 200,
    trezentos: 300,
    quatrocentos: 400,
    quinhentos: 500,
    seiscentos: 600,
    setecentos: 700,
    oitocentos: 800,
    novecentos: 900,
  };

  for (const palavra of limpa.split(/\s+/)) {
    if (palavras[palavra] !== undefined) {
      return palavras[palavra];
    }
  }

  return null;
}

export async function iniciarReconhecimento(tipo = "produto") {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    await mostrarAviso("Seu navegador não suporta reconhecimento de voz. Use outro navegador.");
    return;
  }

  if (state.reconhecimentoAtivo) {
    pararReconhecimento();
    return;
  }

  state.reconhecimentoTipo = tipo;
  state.reconhecimentoVoz = new SpeechRecognition();
  state.reconhecimentoVoz.lang = "pt-BR";
  state.reconhecimentoVoz.interimResults = false;
  state.reconhecimentoVoz.maxAlternatives = 1;
  state.reconhecimentoVoz.continuous = false;
  let teveResultado = false;
  let teveErro = false;

  state.reconhecimentoVoz.onstart = () => {
    state.reconhecimentoAtivo = true;
    const botaoProduto =
      tipo === "ingrediente-receita"
        ? document.getElementById("botaoAudioIngredienteReceita")
        : document.getElementById("botaoAudio");
    const botaoQuantidade =
      tipo === "quantidade-receita"
        ? document.getElementById("botaoAudioQuantidadeReceita")
        : document.getElementById("botaoAudioQuantidade");

    if (tipo === "produto" || tipo === "ingrediente-receita") {
      atualizarStatusAudio("Escutando... fale o alimento agora.");
      if (botaoProduto) botaoProduto.classList.add("active");
    } else {
      atualizarStatusAudio("Escutando... fale a quantidade agora.");
      if (botaoQuantidade) botaoQuantidade.classList.add("active");
    }
  };

  state.reconhecimentoVoz.onresult = async (event) => {
    teveResultado = true;
    const texto = event.results[0][0].transcript;

    if (
      state.reconhecimentoTipo === "produto" ||
      state.reconhecimentoTipo === "ingrediente-receita"
    ) {
      const receita = state.reconhecimentoTipo === "ingrediente-receita";
      const campo = document.getElementById(receita ? "alimentoReceita" : "alimento");
      if (campo) {
        campo.value = texto;
        campo.focus();
        if (receita) {
          campo.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }

      atualizarStatusAudio(`Reconhecido: "${texto}"`);
      if (receita) {
        await mostrarSugestoesReceitaPorTexto(texto);
      } else {
        await mostrarSugestoesPorVoz(texto);
      }
    } else {
      const quantidade = extrairQuantidadeDeTexto(texto);
      if (!quantidade || quantidade <= 0) {
        atualizarStatusAudio(
          "Não entendi a quantidade. Diga apenas o número em gramas.",
        );
        return;
      }

      const campoQuantidade = document.getElementById(
        state.reconhecimentoTipo === "quantidade-receita"
          ? "quantidadeReceita"
          : "quantidade",
      );
      if (campoQuantidade) {
        campoQuantidade.value = quantidade;
        campoQuantidade.focus();
      }

      atualizarStatusAudio(`Quantidade capturada: ${quantidade}`);
    }
  };

  state.reconhecimentoVoz.onerror = (event) => {
    teveErro = true;
    console.error("Erro de voz:", event.error);
    atualizarStatusAudio(obterMensagemErroAudio(event.error));
  };

  state.reconhecimentoVoz.onend = () => {
    state.reconhecimentoAtivo = false;

    const botoes = [
      document.getElementById("botaoAudio"),
      document.getElementById("botaoAudioQuantidade"),
      document.getElementById("botaoAudioIngredienteReceita"),
      document.getElementById("botaoAudioQuantidadeReceita"),
    ];

    botoes.forEach((botao) => botao?.classList.remove("active"));

    const sugestoes = document.getElementById("sugestoes");
    if (!teveResultado && !teveErro && sugestoes && !sugestoes.innerHTML) {
      atualizarStatusAudio("Toque no microfone para tentar de novo.");
    }
  };

  try {
    state.reconhecimentoVoz.start();
  } catch (erro) {
    console.error("Nao foi possivel iniciar o reconhecimento de voz:", erro);
    atualizarStatusAudio("Nao foi possivel iniciar o microfone. Tente novamente.");
  }
}

async function mostrarSugestoesPorVoz(texto) {
  const caixa = document.getElementById("sugestoes");

  if (!caixa) return;

  caixa.innerHTML = "";

  if (!texto || texto.trim().length === 0) return;

  const busca = normalizarBusca(texto);
  let resultados = buscarAlimentosPorTermos(busca, 8);

  if (resultados.length === 0) {
    const externo = await buscarProdutoPorNome(busca);

    if (externo) {
      const salvo = await registrarProdutoExterno(externo);

      if (salvo) {
        atualizarStatusAudio(`Produto encontrado na Open Food Facts e salvo: ${externo.nome}`);
      } else {
        atualizarStatusAudio(`Produto encontrado na Open Food Facts: ${externo.nome}`);
      }

      resultados = [externo];
    }
  }

  if (resultados.length === 0) {
    caixa.innerHTML =
      '<div class="sugestao-item">Nenhum alimento encontrado. Tente falar de outro jeito.</div>';
    return;
  }

  resultados.slice(0, 8).forEach((item) => {
    const div = document.createElement("div");
    div.className = "sugestao-item";
    div.innerText = item.nome;

    div.onclick = () => {
      if (state.reconhecimentoTipo === "ingrediente-receita") {
        preencherIngredienteReceita(item);
      } else {
        prepararQuantidade(item);
      }
      caixa.innerHTML = "";
    };

    caixa.appendChild(div);
  });
}

export function iniciarReconhecimentoReceita() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    mostrarAviso("Seu navegador não suporta reconhecimento de voz.");
    return;
  }

  const reconhecimento = new SpeechRecognition();
  let teveResultado = false;
  let teveErro = false;

  reconhecimento.lang = "pt-BR";
  reconhecimento.interimResults = false;
  reconhecimento.maxAlternatives = 1;

  const botao = document.getElementById("botaoAudioReceita");

  reconhecimento.onstart = () => {
    atualizarStatusAudio("Escutando... fale o nome da receita agora.");
    if (botao) {
      botao.classList.add("active");
    }
  };

  reconhecimento.onresult = (event) => {
    teveResultado = true;
    const texto = event.results[0][0].transcript;
    const campo = document.getElementById("receitas");

    if (campo) {
      campo.value = texto;
      campo.focus();
    }

    atualizarStatusAudio(`Receita reconhecida: "${texto}"`);
  };

  reconhecimento.onerror = (event) => {
    teveErro = true;
    console.error("Erro voz receita:", event.error);
    atualizarStatusAudio(obterMensagemErroAudio(event.error));
  };

  reconhecimento.onend = () => {
    if (botao) {
      botao.classList.remove("active");
    }

    if (!teveResultado && !teveErro) {
      atualizarStatusAudio("Toque no microfone para tentar de novo.");
    }
  };

  try {
    reconhecimento.start();
  } catch (erro) {
    console.error("Nao foi possivel iniciar o reconhecimento de voz:", erro);
    atualizarStatusAudio("Nao foi possivel iniciar o microfone. Tente novamente.");
  }
}
