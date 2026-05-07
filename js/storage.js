const DB_NAME = "app-nutricao";
const DB_VERSION = 2;
const STORES = {
  carrinho: "carrinho",
  industrializados: "industrializados",
};

let dbPromise = null;

function abrirBanco() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORES.carrinho)) {
        db.createObjectStore(STORES.carrinho, { keyPath: "id" });
      }

      let industrializadosStore = null;

      if (!db.objectStoreNames.contains(STORES.industrializados)) {
        industrializadosStore = db.createObjectStore(STORES.industrializados, {
          keyPath: "id",
        });
      } else {
        industrializadosStore = request.transaction.objectStore(
          STORES.industrializados,
        );
      }

      if (!industrializadosStore.indexNames.contains("nome")) {
        industrializadosStore.createIndex("nome", "nome_normalizado", {
          unique: true,
        });
      }

      if (!industrializadosStore.indexNames.contains("codigo_barras")) {
        industrializadosStore.createIndex("codigo_barras", "codigo_barras", {
          unique: false,
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function criarTransacao(db, storeName, mode = "readonly") {
  return db.transaction(storeName, mode).objectStore(storeName);
}

function promisificarRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function aguardarTransacao(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function obterDataAtualISO() {
  const hoje = new Date();

  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

export function obterDataSelecionada() {
  return localStorage.getItem("dataSelecionada") || obterDataAtualISO();
}

export function salvarDataSelecionada(dataISO) {
  localStorage.setItem("dataSelecionada", dataISO);
}

export async function listarCarrinho(dataISO = obterDataSelecionada()) {
  const db = await abrirBanco();
  const store = criarTransacao(db, STORES.carrinho);

  const registro = await promisificarRequest(store.get(`itens-${dataISO}`));

  return registro?.itens || [];
}

export async function salvarCarrinho(
  carrinho,
  dataISO = obterDataSelecionada(),
) {
  const db = await abrirBanco();
  const transaction = db.transaction(STORES.carrinho, "readwrite");
  const store = transaction.objectStore(STORES.carrinho);

  store.put({
    id: `itens-${dataISO}`,
    data: dataISO,
    itens: carrinho,
    atualizado_em: new Date().toISOString(),
  });

  await aguardarTransacao(transaction);
}

export async function listarIndustrializados() {
  const db = await abrirBanco();
  const store = criarTransacao(db, STORES.industrializados);
  return promisificarRequest(store.getAll());
}

export async function buscarIndustrializadoPorNome(nomeNormalizado) {
  if (!nomeNormalizado) return null;

  const db = await abrirBanco();
  const store = criarTransacao(db, STORES.industrializados);
  const index = store.index("nome");
  return (await promisificarRequest(index.get(nomeNormalizado))) || null;
}

export async function buscarIndustrializadoPorCodigo(codigoBarras) {
  if (!codigoBarras) return null;

  const db = await abrirBanco();
  const store = criarTransacao(db, STORES.industrializados);
  const index = store.index("codigo_barras");
  return (
    (await promisificarRequest(index.get(String(codigoBarras).trim()))) || null
  );
}

export async function salvarIndustrializado(produto) {
  const db = await abrirBanco();
  const transaction = db.transaction(STORES.industrializados, "readwrite");
  const store = transaction.objectStore(STORES.industrializados);

  store.put(produto);
  await aguardarTransacao(transaction);
}

