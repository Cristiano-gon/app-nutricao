const CACHE_NAME = "app-nutricao-v1";

const APP_SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/app-icon.svg",
  "icons/app-icon-192.png",
  "icons/app-icon-512.png",
  "css/style.css",
  "js/alimentosIndex.js",
  "js/alimentosRepository.js",
  "js/api.js",
  "js/app.js",
  "js/busca.js",
  "js/calculos.js",
  "js/carrinho.js",
  "js/config.js",
  "js/constants.js",
  "js/dialog.js",
  "js/exportacao.js",
  "js/jsonSyncService.js",
  "js/metas.js",
  "js/modal.js",
  "js/openFoodFactsService.js",
  "js/produtos.js",
  "js/receitas.js",
  "js/render.js",
  "js/scanner.js",
  "js/state.js",
  "js/storage.js",
  "js/utils.js",
  "js/voz.js",
  "js/controllers/actions.js",
  "js/controllers/carrinhoController.js",
  "js/controllers/exportController.js",
  "js/controllers/formController.js",
  "js/controllers/index.js",
  "js/controllers/modalController.js",
  "js/controllers/scannerController.js",
  "alimentos/bebidas.json",
  "alimentos/carnes.json",
  "alimentos/cereais.json",
  "alimentos/frutas.json",
  "alimentos/gorduras_oleos.json",
  "alimentos/legumes.json",
  "alimentos/leguminosas.json",
  "alimentos/leite_derivados.json",
  "alimentos/miscelaneas.json",
  "alimentos/nozes_sementes.json",
  "alimentos/ovos.json",
  "alimentos/pescados_frutos_do_mar.json",
  "alimentos/produtos_acucarados.json",
  "alimentos/produtos_industrializados.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request)
        .then((response) => {
          if (!response || response.status !== 200) return response;

          const url = new URL(request.url);
          if (url.origin === self.location.origin) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }

          return response;
        })
        .catch(() => {
          if (request.mode === "navigate") {
            return caches.match("index.html");
          }
          return Response.error();
        });
    }),
  );
});
