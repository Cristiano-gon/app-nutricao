import { state } from "./state.js";
import { numero, setTexto } from "./utils.js";

export function fecharModalEditarQuantidade() {
  const modal = document.getElementById("modalEditarQuantidade");

  if (modal) {
    modal.classList.remove("show");
  }

  state.indexEditando = null;
}

export function abrirModalNutricional(index) {
  const item = state.carrinho[index];

  if (!item) return;

  const modalNome = document.getElementById("modalNome");
  const modalTabela = document.getElementById("modalTabela");
  const modalNutricional = document.getElementById("modalNutricional");

  if (!modalNome || !modalTabela || !modalNutricional) return;

  modalNome.innerText = item.nome;

  modalTabela.innerHTML = `
    <table>
      <tr><td>Fonte</td><td>${item.fonte || "Banco local"}</td></tr>
      <tr><td>Marca</td><td>${item.marca || "-"}</td></tr>
      <tr><td>Código de barras</td><td>${item.codigo_barras || "-"}</td></tr>
      <tr><td>Embalagem</td><td>${item.quantidade_embalagem || "-"}</td></tr>
      <tr><td>Nutri-Score</td><td>${String(item.nutriscore || "-").toUpperCase()}</td></tr>
      <tr><td>NOVA</td><td>${item.nova_group || "-"}</td></tr>
      <tr><td>Quantidade</td><td>${item.qtd} ${item.unidade_base || "g"}</td></tr>
      <tr><td>Calorias</td><td>${numero(item.kcal).toFixed(2)} kcal</td></tr>
      <tr><td>Carboidratos</td><td>${numero(item.carb).toFixed(2)} g</td></tr>
      <tr><td>Açúcares totais</td><td>${numero(item.acucares_totais).toFixed(2)} g</td></tr>
      <tr><td>Açúcares adicionados</td><td>${numero(item.acucares_adicionados).toFixed(2)} g</td></tr>
      <tr><td>Lactose</td><td>${numero(item.lactose).toFixed(2)} g</td></tr>
      <tr><td>Galactose</td><td>${numero(item.galactose).toFixed(2)} g</td></tr>
      <tr><td>Proteínas</td><td>${numero(item.prot).toFixed(2)} g</td></tr>
      <tr><td>Gorduras totais</td><td>${numero(item.gord).toFixed(2)} g</td></tr>
      <tr><td>Gorduras saturadas</td><td>${numero(item.acidos_graxos_saturados).toFixed(2)} g</td></tr>
      <tr><td>Gorduras trans</td><td>${numero(item.gordura_trans).toFixed(2)} g</td></tr>
      <tr><td>Fibra</td><td>${numero(item.fibra).toFixed(2)} g</td></tr>
      <tr><td>Sódio</td><td>${numero(item.sodio).toFixed(2)} mg</td></tr>
      <tr><td>Cálcio</td><td>${numero(item.calcio).toFixed(2)} mg</td></tr>
      <tr><td>Magnésio</td><td>${numero(item.magnesio).toFixed(2)} mg</td></tr>
      <tr><td>Potássio</td><td>${numero(item.potassio).toFixed(2)} mg</td></tr>
      <tr><td>Ferro</td><td>${numero(item.ferro).toFixed(2)} mg</td></tr>
      <tr><td>Zinco</td><td>${numero(item.zinco).toFixed(2)} mg</td></tr>
      <tr><td>Vitamina C</td><td>${numero(item.vitamina_c).toFixed(2)} mg</td></tr>
      <tr><td>Ômega 3</td><td>${numero(item.omega3).toFixed(2)} g</td></tr>
      <tr><td>Ômega 6</td><td>${numero(item.omega6).toFixed(2)} g</td></tr>
    </table>
  `;

  modalNutricional.style.display = "flex";
}

export function fecharModalNutricional() {
  const modal = document.getElementById("modalNutricional");
  if (modal) modal.style.display = "none";
}

export function abrirModalMacros() {
  const totaisAtual = {
    kcal: parseFloat(document.getElementById("kcal-center")?.innerText) || 0,
    carb: parseFloat(document.getElementById("carb")?.innerText) || 0,
    prot: parseFloat(document.getElementById("prot")?.innerText) || 0,
    gord: parseFloat(document.getElementById("gord")?.innerText) || 0,
  };

  const total = totaisAtual.carb + totaisAtual.prot + totaisAtual.gord;

  if (total === 0) return;

  const pctCarb = ((totaisAtual.carb / total) * 100).toFixed(1);
  const pctProt = ((totaisAtual.prot / total) * 100).toFixed(1);
  const pctGord = ((totaisAtual.gord / total) * 100).toFixed(1);

  setTexto("pctCarb", pctCarb);
  setTexto("gCarb", totaisAtual.carb.toFixed(1));
  setTexto("pctProt", pctProt);
  setTexto("gProt", totaisAtual.prot.toFixed(1));
  setTexto("pctGord", pctGord);
  setTexto("gGord", totaisAtual.gord.toFixed(1));

  const fillCarb = document.getElementById("fillCarb");
  const fillProt = document.getElementById("fillProt");
  const fillGord = document.getElementById("fillGord");

  if (fillCarb) fillCarb.style.width = pctCarb + "%";
  if (fillProt) fillProt.style.width = pctProt + "%";
  if (fillGord) fillGord.style.width = pctGord + "%";

  const modal = document.getElementById("modalMacros");
  if (modal) modal.classList.add("show");
}

export function fecharModalMacros() {
  const modal = document.getElementById("modalMacros");
  if (modal) modal.classList.remove("show");
}
