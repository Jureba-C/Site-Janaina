import { arteDaMarca, type Arte } from "../../../../../server/loja/src/componentes/empresas/artes";
import { marcaDaImagem, marcaDoNome, type Marca } from "../../../../../server/loja/src/componentes/empresas/marca";
import { criarRevelador } from "../../../../../server/loja/src/componentes/empresas/revelador";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const PECAS: [string, string, string, string][] = [
  ["branca", "Caneca porcelana branca", "325 ml", "R$ 40,00"], ["alca", "Caneca alça e dentro colorida", "325 ml", "R$ 45,00"],
  ["preta", "Caneca 100% preta", "325 ml", "R$ 50,00"], ["inox", "Garrafa inox prata", "500 ml", "R$ 60,00"],
  ["basica", "Garrafa de alumínio básica", "500 ml", "R$ 55,00"], ["termica", "Garrafa térmica", "500 ml", "R$ 120,00"],
  ["mousepad", "Mousepad personalizado", "", "a partir de R$ 25,00"], ["botton", "Botton broche médio", "4,4 cm", "a partir de R$ 5,00"],
];
const MOMENTOS: [string, string, string, string[]][] = [
  ["boas", "Chegada no time", "Caneca e garrafa esperando na mesa no primeiro dia.", ["alca", "termica"]],
  ["evento", "Dia de evento", "Botton para todo mundo, caneca e garrafa para levar para casa.", ["alca", "termica", "botton"]],
  ["ano", "Fim de ano", "Um obrigado para a equipe e para os clientes, pronto para presente.", ["alca"]],
];
const CORES = [["Azul", "#1450B4"], ["Verde", "#17493A"], ["Laranja", "#E9682B"], ["Vinho", "#8F1D2C"], ["Amarelo", "#F0A93B"], ["Preto", "#1E1E20"]];
const canais = (tom: string) => [1, 3, 5].map(i => parseInt(tom.slice(i, i + 2), 16));
const maisPerto = (tom: string) => CORES.map(([, c]) => [c, canais(c).reduce((s, v, i) => s + (v - canais(tom)[i]) ** 2, 0)] as const).sort((a, b) => a[1] - b[1])[0][0];
const escolhidas = new Set<string>();
let quantidade = "30", cor = CORES[0][1], marca: Marca | null = null, vez = 0;

$("trio").innerHTML = MOMENTOS.map(([foto, nome, texto], i) => `<div><img src="img/${foto}-3.webp" alt="" width="1000" height="1250" loading="lazy"><h3>${nome}</h3><p>${texto}</p><button type="button" data-momento="${i}">Pedir este conjunto</button></div>`).join("");
$("grade").innerHTML = PECAS.map(([id, nome, medida, preco]) => `<label class="peca"><input type="checkbox" value="${id}"><span><img src="img/u_${id}-3.webp" alt="" width="640" height="640" loading="lazy"></span><b>${nome}</b><small>${[medida, preco].filter(Boolean).join(", ")}</small></label>`).join("");
$("cores").innerHTML = CORES.map(([nome, tom]) => `<button type="button" style="--c:${tom}" data-cor="${tom}" aria-label="${nome}" aria-pressed="${tom === cor}"></button>`).join("");
$("qtd").innerHTML = ["10", "30", "50", "100"].map(q => `<button type="button" data-q="${q}" aria-pressed="${q === quantidade}">${q}</button>`).join("") + `<input inputmode="numeric" maxlength="5" placeholder="Outra" aria-label="Outra quantidade" id="outra">`;

const nomes = () => PECAS.filter(([id]) => escolhidas.has(id)).map(([, nome]) => nome);
function mostrar() {
  document.querySelectorAll<HTMLInputElement>(".peca input").forEach(i => { i.checked = escolhidas.has(i.value); });
  $("lista").textContent = nomes().join(", ") || "Marque as peças acima ou conte no campo de detalhe.";
  document.querySelectorAll<HTMLElement>("[data-q]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.q === quantidade)));
  const n = escolhidas.size;
  $("barra").textContent = `${n} ${n === 1 ? "peça escolhida" : "peças escolhidas"}. Pedir orçamento`;
  $("barra").hidden = !n || perto;
}
let perto = false;
new IntersectionObserver(([e]) => { perto = e.isIntersecting || e.boundingClientRect.top < 0; mostrar(); }).observe($("orcamento"));
$("grade").addEventListener("change", e => { const i = e.target as HTMLInputElement; if (i.checked) escolhidas.add(i.value); else escolhidas.delete(i.value); mostrar(); });
$("trio").addEventListener("click", e => { const m = (e.target as HTMLElement).dataset.momento; if (!m) return; escolhidas.clear(); MOMENTOS[Number(m)][3].forEach(p => escolhidas.add(p)); mostrar(); $("orcamento").scrollIntoView(); });
$("qtd").addEventListener("click", e => { const q = (e.target as HTMLElement).dataset.q; if (!q) return; quantidade = q; $<HTMLInputElement>("outra").value = ""; mostrar(); });
$("outra").addEventListener("input", e => { const i = e.target as HTMLInputElement; i.value = i.value.replace(/\D/g, ""); quantidade = i.value || "30"; mostrar(); });
$("form").addEventListener("submit", e => {
  e.preventDefault();
  const detalhe = $<HTMLTextAreaElement>("detalhe").value.trim(), data = $<HTMLInputElement>("data").value, empresa = $<HTMLInputElement>("nome").value.trim();
  $("erro").textContent = nomes().length || detalhe ? "" : "Marque pelo menos uma peça ou escreva o que você precisa.";
  if ($("erro").textContent) return;
  const texto = [`Olá! Quero um orçamento para ${empresa ? `a empresa ${empresa}` : "a minha empresa"}.`, nomes().length && `Peças: ${nomes().join(", ")}`, `Quantidade: ${quantidade}`, data && `Para: ${data.split("-").reverse().join("/")}`, detalhe].filter(Boolean).join("\n");
  window.open(`https://api.whatsapp.com/send?phone=5561996927401&text=${encodeURIComponent(texto)}`, "_blank", "noopener");
});

const tela = $<HTMLCanvasElement>("cena"), folha = document.createElement("canvas"), estreita = matchMedia("(max-width: 859px)");
const revelador = criarRevelador(folha, () => pintar());
const LUGARES: [Arte, number, boolean][] = [["mosaico", 0.3465, true], ["lisa", 0.3465, true], ["logoClaro", 0.3465, true], ["logo", 0.453, true], ["faixa", 0.3465, true], ["lisa", 1, false]];
async function pintar() {
  if (!revelador || !marca) return;
  const minha = ++vez, [cena, artes] = await Promise.all([revelador.abrirCena(`${estreita.matches ? "vitrineM" : "vitrine"}@${CORES.find(([, c]) => c === cor)![0].toLowerCase()}`), Promise.all(LUGARES.map(([arte, p, curva]) => arteDaMarca(marca!, cor, arte, p, curva)))]);
  if (minha !== vez) return;
  revelador.revelar(cena, Math.min(2200, tela.clientWidth * Math.min(2, devicePixelRatio || 1)), { vagas: artes.map(atual => ({ atual, modo: "fundir" as const })) });
  tela.width = folha.width; tela.height = folha.height;
  tela.getContext("2d")!.drawImage(folha, 0, 0);
  tela.dataset.pronta = cor;
}
function porCor(nova: string) {
  cor = nova; tela.style.background = nova;
  document.querySelectorAll<HTMLElement>("[data-cor]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cor === nova)));
}
$("cores").addEventListener("click", e => { const c = (e.target as HTMLElement).dataset.cor; if (c) { porCor(c); pintar(); } });
const escrever = async (nome: string) => { const nova = await marcaDoNome(nome.trim() || "Sua marca"); if (nova) { marca = nova; pintar(); } };
$("nome").addEventListener("input", e => escrever((e.target as HTMLInputElement).value));
$("logo").addEventListener("change", async e => {
  const arquivo = (e.target as HTMLInputElement).files?.[0];
  if (!arquivo) return;
  const endereco = URL.createObjectURL(arquivo), nova = await marcaDaImagem(endereco).catch(() => null);
  URL.revokeObjectURL(endereco);
  $("aviso").textContent = nova ? "" : "Não consegui abrir esse arquivo. Tente um PNG ou JPG.";
  if (nova) { marca = nova; if (nova.tom) porCor(maisPerto(nova.tom)); pintar(); }
});
let largura = innerWidth;
addEventListener("resize", () => { if (innerWidth !== largura) { largura = innerWidth; pintar(); } });
mostrar();
escrever("");
