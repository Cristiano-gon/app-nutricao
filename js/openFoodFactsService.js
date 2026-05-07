import { detectarUnidade, numero } from "./utils.js";
import { normalizarBusca } from "./alimentosIndex.js";

const OPEN_FOOD_FACTS_BASE_URL = "https://world.openfoodfacts.org";
const OPEN_FOOD_FACTS_TIMEOUT_MS = 12000;
const OPEN_FOOD_FACTS_FIELDS = [
  "code",
  "product_name",
  "product_name_pt",
  "generic_name",
  "brands",
  "quantity",
  "serving_size",
  "categories",
  "image_url",
  "nutrition_grades",
  "nova_group",
  "nutriments",
];

function camposOpenFoodFacts() {
  return OPEN_FOOD_FACTS_FIELDS.join(",");
}

async function fetchJSON(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OPEN_FOOD_FACTS_TIMEOUT_MS);

  try {
    const resposta = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    if (!resposta.ok) {
      throw new Error(`Open Food Facts respondeu ${resposta.status}`);
    }

    return await resposta.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function nomeProdutoOpenFood(produto) {
  return (
    produto.product_name_pt ||
    produto.product_name ||
    produto.generic_name ||
    produto.brands ||
    "produto sem nome"
  ).trim();
}

function sodiumEmMg(nutriments) {
  const sodium = numero(nutriments["sodium_100g"]);
  if (sodium) return sodium * 1000;

  const salt = numero(nutriments["salt_100g"]);
  if (salt) return (salt / 2.5) * 1000;

  return 0;
}

function normalizarProdutoOpenFood(produto, codigo = null) {
  const n = produto.nutriments || {};
  const nomeProduto = nomeProdutoOpenFood(produto);

  return {
    numero_taco: null,
    nome: nomeProduto,
    grupo: "industrializados",
    categoria: "Open Food Facts",
    codigo_barras: codigo || produto.code || null,
    marca: produto.brands || "",
    quantidade_embalagem: produto.quantity || "",
    porcao: produto.serving_size || "",
    imagem_url: produto.image_url || "",
    nutriscore: produto.nutrition_grades || "",
    nova_group: produto.nova_group || null,
    fonte: "Open Food Facts",
    unidade_base: detectarUnidade({
      nome: nomeProduto,
      grupo: "industrializados",
    }),
    umidade: 0,
    energia_kcal:
      numero(n["energy-kcal_100g"]) ||
      numero(n["energy-kcal"]) ||
      numero(n["energy_100g"]) / 4.184 ||
      0,
    energia_kj:
      numero(n["energy-kj_100g"]) ||
      numero(n["energy-kj"]) ||
      numero(n["energy_100g"]) ||
      0,
    prot: numero(n["proteins_100g"]),
    gord: numero(n["fat_100g"]),
    colesterol: numero(n["cholesterol_100g"]) * 1000,
    carb: numero(n["carbohydrates_100g"]),
    fibra: numero(n["fiber_100g"]),
    cinzas: 0,
    calcio: numero(n["calcium_100g"]) * 1000,
    magnesio: numero(n["magnesium_100g"]) * 1000,
    manganes: numero(n["manganese_100g"]) * 1000,
    fosforo: numero(n["phosphorus_100g"]) * 1000,
    ferro: numero(n["iron_100g"]) * 1000,
    sodio: sodiumEmMg(n),
    potassio: numero(n["potassium_100g"]) * 1000,
    cobre: numero(n["copper_100g"]) * 1000,
    zinco: numero(n["zinc_100g"]) * 1000,
    retinol: numero(n["vitamin-a_100g"]) * 1000000,
    tiamina: numero(n["vitamin-b1_100g"]) * 1000,
    riboflavina: numero(n["vitamin-b2_100g"]) * 1000,
    piridoxina: numero(n["vitamin-b6_100g"]) * 1000,
    niacina: numero(n["vitamin-pp_100g"]) * 1000,
    vitamina_c: numero(n["vitamin-c_100g"]) * 1000,
    acidos_graxos_saturados: numero(n["saturated-fat_100g"]),
    acidos_graxos_monoinsaturados: numero(n["monounsaturated-fat_100g"]),
    acidos_graxos_poliinsaturados: numero(n["polyunsaturated-fat_100g"]),
    omega3: numero(n["omega-3-fat_100g"]),
    omega6: numero(n["omega-6-fat_100g"]),
    gordura_trans: numero(n["trans-fat_100g"]),
    acucares_totais: numero(n["sugars_100g"]),
    acucares_adicionados: numero(n["added-sugars_100g"]),
    lactose: numero(n["lactose_100g"]),
    galactose: numero(n["galactose_100g"]),
  };
}

function produtoTemDadosNutricionais(produto) {
  const n = produto.nutriments || {};

  return (
    nomeProdutoOpenFood(produto) !== "produto sem nome" &&
    (numero(n["energy-kcal_100g"]) ||
      numero(n["energy-kcal"]) ||
      numero(n["energy_100g"]) ||
      numero(n["proteins_100g"]) ||
      numero(n["fat_100g"]) ||
      numero(n["carbohydrates_100g"]) ||
      numero(n["fiber_100g"]) ||
      numero(n["sugars_100g"]))
  );
}

export async function buscarProdutoExternoPorCodigo(codigo) {
  const codigoLimpo = String(codigo).trim();
  if (!codigoLimpo) return null;

  try {
    const url =
      `${OPEN_FOOD_FACTS_BASE_URL}/api/v2/product/${encodeURIComponent(
        codigoLimpo,
      )}.json?fields=${encodeURIComponent(camposOpenFoodFacts())}`;

    const dados = await fetchJSON(url);

    if (dados.status !== 1 || !dados.product) return null;
    if (!produtoTemDadosNutricionais(dados.product)) return null;

    return normalizarProdutoOpenFood(dados.product, codigoLimpo);
  } catch (erro) {
    console.error("Erro na Open Food Facts:", erro);
    return null;
  }
}

export async function buscarProdutosOpenFoodPorNome(nome, limite = 8) {
  const busca = String(nome || "").toLowerCase().trim();
  if (!busca) return [];

  try {
    const params = new URLSearchParams({
      search_terms: busca,
      search_simple: "1",
      action: "process",
      json: "1",
      page_size: String(limite),
      fields: camposOpenFoodFacts(),
    });

    const dados = await fetchJSON(
      `${OPEN_FOOD_FACTS_BASE_URL}/cgi/search.pl?${params.toString()}`,
    );

    if (!dados.products?.length) return [];

    return dados.products
      .filter((produto) => produtoTemDadosNutricionais(produto))
      .map((produto) => normalizarProdutoOpenFood(produto));
  } catch (erro) {
    console.error("Erro ao buscar produto externo:", erro);
    return [];
  }
}

function consultasPorNome(nome) {
  const busca = String(nome || "").toLowerCase().trim();
  const semAcento = normalizarBusca(busca);
  const termos = semAcento.split(/\s+/).filter(Boolean);
  const consultas = [busca, semAcento];

  if (termos.length > 1) {
    consultas.push(termos.slice().reverse().join(" "));
  }

  const marcaProvavel = termos.find((termo) => termo.length >= 4);
  if (marcaProvavel) {
    const demaisTermos = termos.filter((termo) => termo !== marcaProvavel);
    consultas.push([marcaProvavel, ...demaisTermos].join(" "));
  }

  return [...new Set(consultas.filter(Boolean))];
}

export async function buscarProdutosOpenFoodPorNomeAmplo(nome, limite = 8) {
  const resultados = [];
  const chaves = new Set();

  for (const consulta of consultasPorNome(nome)) {
    const encontrados = await buscarProdutosOpenFoodPorNome(consulta, limite);

    encontrados.forEach((produto) => {
      const chave = produto.codigo_barras || normalizarBusca(produto.nome);
      if (!chaves.has(chave)) {
        chaves.add(chave);
        resultados.push(produto);
      }
    });

    if (resultados.length >= limite) break;
  }

  return resultados.slice(0, limite);
}

export async function buscarProdutoPorNome(nome) {
  const resultados = await buscarProdutosOpenFoodPorNomeAmplo(nome, 20);
  return resultados[0] || null;
}
