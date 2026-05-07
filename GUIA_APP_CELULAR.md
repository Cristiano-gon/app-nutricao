# Guia para publicar e instalar o App Nutricao no celular

Este projeto agora esta preparado como PWA, ou seja, um aplicativo instalavel pelo navegador. O usuario abre um link HTTPS no celular e instala na tela inicial, sem precisar passar pela Play Store no primeiro momento.

## O que ja foi feito no codigo

- `manifest.webmanifest`: informa nome, icones, cor, tela inicial e modo standalone.
- `sw.js`: service worker para cache dos arquivos principais.
- `icons/app-icon-192.png` e `icons/app-icon-512.png`: icones usados na instalacao.
- `index.html`: metatags mobile, manifest, apple touch icon e registro do service worker.

## Caminho recomendado agora

### 1. Testar no notebook

No terminal, dentro da pasta do projeto:

```powershell
python server.py
```

Abrir:

```text
http://127.0.0.1:5500/index.html
```

No navegador, abrir o DevTools e verificar em `Application > Manifest` se o manifesto aparece.

### 2. Publicar em HTTPS

Para instalar no celular e usar camera/codigo de barras com estabilidade, o app precisa estar em HTTPS.

Opcoes:

- Netlify/Vercel/GitHub Pages: mais simples, mas somente parte estatica.
- Render/Railway/Fly.io: melhor para manter o `server.py` e a rota `/api/produtos-industrializados`.

Para este projeto, prefira uma hospedagem Python se quiser manter o ecossistema atual com `server.py`.

### 3. Preparar para subir

Coloque o projeto em um repositorio GitHub.

Arquivos importantes que precisam ir:

- `index.html`
- `css/`
- `js/`
- `alimentos/`
- `manifest.webmanifest`
- `sw.js`
- `icons/`
- `server.py`

### 4. Publicar no Render usando o servidor Python

No Render, criar um novo Web Service apontando para o repositorio.

Configurar:

```text
Runtime: Python
Build Command: vazio
Start Command: python server.py
```

Adicionar variavel de ambiente:

```text
HOST=0.0.0.0
```

Depois de publicar, o Render vai gerar uma URL HTTPS.

Exemplo:

```text
https://seu-app.onrender.com/index.html
```

### 5. Instalar no Android

No celular Android:

1. Abrir a URL HTTPS no Chrome.
2. Tocar no menu de tres pontos.
3. Tocar em `Instalar app` ou `Adicionar a tela inicial`.
4. Confirmar.

O app aparece na tela inicial como aplicativo.

### 6. Instalar no iPhone

No iPhone:

1. Abrir a URL HTTPS no Safari.
2. Tocar no botao de compartilhar.
3. Tocar em `Adicionar a Tela de Inicio`.
4. Confirmar.

No iPhone, use Safari para instalar. Chrome no iOS nao instala PWA do mesmo jeito.

## Onde os dados ficam

Hoje, os dados principais ficam no proprio celular:

- diario alimentar
- receitas
- metas/configuracoes
- produtos salvos localmente

Isso e bom para uso individual e funciona como app offline depois do primeiro carregamento.

Para sincronizar entre notebook e celular, ou entre varios celulares, o proximo passo e colocar um banco online, como Supabase ou Firebase.

## Quando virar APK de verdade

Depois que o PWA estiver funcionando bem, o caminho para APK/Play Store e empacotar com Capacitor:

```powershell
npm create @capacitor/app
npx cap add android
npx cap open android
```

Esse passo exige Android Studio instalado e uma etapa separada de build/assinatura. Para agora, PWA e o melhor primeiro aplicativo real: instala no celular, usa icone, abre em tela cheia e preserva o app que ja existe.
