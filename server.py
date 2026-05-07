from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import unicodedata


ROOT = Path(__file__).resolve().parent
PRODUTOS_JSON = ROOT / "alimentos" / "produtos_industrializados.json"


def normalizar_texto(texto):
    texto = str(texto or "").strip().lower()
    texto = unicodedata.normalize("NFD", texto)
    return "".join(char for char in texto if unicodedata.category(char) != "Mn")


def chave_produto(produto):
    codigo = str(produto.get("codigo_barras") or "").strip()
    if codigo:
        return f"codigo:{codigo}"
    return f"nome:{normalizar_texto(produto.get('nome'))}"


def ler_produtos():
    if not PRODUTOS_JSON.exists():
        return []

    with PRODUTOS_JSON.open("r", encoding="utf-8") as arquivo:
        dados = json.load(arquivo)

    if not isinstance(dados, list):
        raise ValueError("produtos_industrializados.json precisa conter uma lista.")

    return dados


def salvar_produtos(produtos):
    PRODUTOS_JSON.parent.mkdir(parents=True, exist_ok=True)
    conteudo = json.dumps(produtos, ensure_ascii=False, indent=2)
    PRODUTOS_JSON.write_text(f"{conteudo}\n", encoding="utf-8")


def inserir_ou_atualizar_produto(produto):
    if not isinstance(produto, dict) or not produto.get("nome"):
        raise ValueError("Produto invalido.")

    produtos = ler_produtos()
    nova_chave = chave_produto(produto)

    for indice, produto_existente in enumerate(produtos):
        if chave_produto(produto_existente) == nova_chave:
            produtos[indice] = {**produto_existente, **produto}
            salvar_produtos(produtos)
            return "atualizado"

    produtos.append(produto)
    produtos.sort(key=lambda item: normalizar_texto(item.get("nome")))
    salvar_produtos(produtos)
    return "inserido"


class AppNutricaoHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def responder_json(self, status, dados):
        conteudo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(conteudo)))
        self.end_headers()
        self.wfile.write(conteudo)

    def do_POST(self):
        if self.path != "/api/produtos-industrializados":
            self.responder_json(404, {"ok": False, "erro": "Rota nao encontrada."})
            return

        try:
            tamanho = int(self.headers.get("Content-Length", "0"))
            corpo = self.rfile.read(tamanho).decode("utf-8")
            produto = json.loads(corpo)
            acao = inserir_ou_atualizar_produto(produto)
            self.responder_json(200, {"ok": True, "acao": acao})
        except Exception as erro:
            self.responder_json(400, {"ok": False, "erro": str(erro)})


def main():
    porta = int(os.environ.get("PORT", "5500"))
    host = os.environ.get("HOST", "127.0.0.1")
    servidor = ThreadingHTTPServer((host, porta), AppNutricaoHandler)
    print(f"Host ativo: http://{host}:{porta}/index.html")
    print(f"App Nutrição em http://127.0.0.1:{porta}/index.html")
    print("Produtos externos serão salvos em alimentos/produtos_industrializados.json")
    servidor.serve_forever()


if __name__ == "__main__":
    main()
