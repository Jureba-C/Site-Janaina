import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { CENAS, VISTAS, neutralizar } from "./cenas.mjs";

const AQUI = import.meta.dirname, SERVIDOR = path.join(AQUI, "../../../../server");
const pedir = createRequire(path.join(SERVIDOR, "package.json"));
const sharp = pedir("sharp");
const formas = path.join(process.argv[2], "formas.cjs");
execFileSync("npx", ["rolldown", "loja/src/modelo/formas.ts", "--platform", "node", "--format", "cjs", "-o", formas], { cwd: SERVIDOR, stdio: "ignore" });
const { corposNaTela } = createRequire(import.meta.url)(formas);

const COLORIDAS = /azul|verde|vermelha|amarela|laranja|rosa|ipe-|chopp|whisky|copo|bambu|presente|marinho|vinho/;
const PLANAS = { "botton": [55, 71, 21, 30], "mousepad-retangular": [55, 63, 32, 40], "chaveiro": [55, 76, 20, 24], "abridor": [44.5, 69, 19, 26] };
const ESCURAS = /^(caneca-preta|cheia-breu|termica-breu|xicara-preta)$/;
const caixas = {};

async function preparar(peca) {
  if (caixas[peca]) return;
  let img = sharp(path.join(SERVIDOR, "img/prateleira", `larga-${peca}.webp`));
  const { width: w, height: h } = await img.metadata();
  const corte = /whisky|copo|vidro/.test(peca) ? 150 : 235;
  const { data } = await img.clone().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > corte) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  caixas[peca] = [x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h, w / h];
  const piso = /chopp|whisky|copo|vidro/.test(peca) ? 150 : 205;
  for (let i = 3; i < data.length; i += 4) data[i] = Math.max(0, Math.round((data[i] - piso) * 255 / (255 - piso)));
  if (/^caneca-/.test(peca)) neutralizar(data, 4);
  img = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  if (!COLORIDAS.test(peca)) img = img.modulate({ saturation: 0.12 });
  await img.resize({ width: Math.min(w, 1000) }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(AQUI, "img", `${peca}.webp`));
}

let conta = 0;
function arte(peca, texto) {
  if (!texto) return "";
  const id = `a${conta++}`, cor = ESCURAS.test(peca) ? "#fff" : "#151515";
  if (texto === "logo") {
    const por = (cx, cy, larg, gira = "") => `<use href="#logo-arte" x="${(cx - larg / 2).toFixed(1)}" y="${(cy - larg * 0.295).toFixed(1)}" width="${larg.toFixed(1)}" height="${(larg * 0.59).toFixed(1)}" color="${cor}"${gira}/>`;
    if (PLANAS[peca]) return por(PLANAS[peca][0], PLANAS[peca][1], PLANAS[peca][2] * 1.62);
    return corposNaTela(peca).map(({ cx, cy, raio, altura }) => raio < 17 ? por(cx + (ESCURAS.test(peca) ? 1.6 : 0), cy, altura * 0.76, ` transform="rotate(-90 ${cx} ${cy})"`) : ESCURAS.test(peca) ? por(cx + raio * 0.2, cy, raio * 1.02) : por(cx, cy, Math.min(raio * 1.34, altura * 1.1))).join("");
  }
  const linhas = texto.split("|"), letras = Math.max(...linhas.map(l => l.length));
  if (PLANAS[peca]) {
    const [cx, cy, meia, alto] = PLANAS[peca], t = Math.min(alto / linhas.length * 0.86, (meia * 1.75) / (letras * 0.6)), topo = cy - (t * (linhas.length - 1)) / 2;
    return linhas.map((l, i) => `<text x="${cx}" y="${(topo + i * t + t * 0.34).toFixed(1)}" font-size="${t.toFixed(1)}" fill="${cor}">${l}</text>`).join("");
  }
  return (corposNaTela(peca) || []).map(({ cx, cy, raio, queda, altura }, k) => {
    if (raio < 17) {
      const t = Math.min(raio * 0.82, (altura * 1.02) / (linhas.join(" ").length * 0.58));
      return `<text transform="translate(${cx + t * 0.34} ${cy}) rotate(-90)" font-size="${t.toFixed(1)}" fill="${cor}">${linhas.join(" ")}</text>`;
    }
    const t = Math.min(raio * 0.62, (raio * (ESCURAS.test(peca) ? 1.02 : 1.6)) / (letras * 0.6), (altura * 0.6) / linhas.length);
    const topo = cy - (t * (linhas.length - 1)) / 2 + t * 0.34;
    return linhas.map((l, i) => {
      const y = topo + i * t * 1.02 - queda * 0.35, d = `M${cx - raio} ${y.toFixed(1)}A${raio} ${queda.toFixed(1)} 0 0 0 ${cx + raio} ${y.toFixed(1)}`;
      return `<path id="${id}${k}${i}" d="${d}" fill="none"/><text font-size="${t.toFixed(1)}" fill="${cor}"><textPath href="#${id}${k}${i}" startOffset="${ESCURAS.test(peca) ? 59 : 50}%">${l}</textPath></text>`;
    }).join("");
  }).join("");
}

const usadas = new Set();
const P = (peca, texto = "", extra = "") => { usadas.add(peca); return `@@${peca}~${texto}~${extra}@@`; };
const montar = html => html.replace(/@@([^~]+)~([^~]*)~([^@]*)@@/g, (_, peca, texto, extra) => {
  const [x, y, w, h, prop] = caixas[peca];
  const pos = `left:${(-x / w * 100).toFixed(2)}%;top:${(-y / h * 100).toFixed(2)}%;width:${(100 / w).toFixed(2)}%`;
  return `<span class="peca" data-peca="${peca}" style="--p:${((w / h) * prop).toFixed(4)};${extra}"><span style="${pos}"><img src="img/${peca}.webp" alt="" decoding="async"><svg viewBox="0 0 150 130" aria-hidden="true">${arte(peca, texto)}</svg></span></span>`;
});

const real = v => `R$ ${v.toFixed(2).replace(".", ",")}`;
const LOGO = fs.readFileSync(path.join(SERVIDOR, "img/logo.svg"), "utf8").replace(/#[0-9a-f]{6}\b/gi, "currentColor").replace("<svg ", '<svg class="logo" ');
const ZAP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 8 19.2z"/><path d="M9 8.6c0 3.4 3 6.4 6.4 6.4l1-1.7-2.2-1.2-.9.9c-1.2-.5-2-1.4-2.5-2.5l.9-.9-1-2.2z"/></svg>';

const LOGO_DA_ARTE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="logo-arte" viewBox="0 0 190 112">${LOGO.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$|<title>.*?<\/title>/g, "")}</symbol></svg>`;
const cena = nome => {
  const [vista] = nome.split("_"), [L, A, base] = VISTAS[vista];
  return `<span class="cena" style="aspect-ratio:${L}/${A}"><img src="cenas/${nome}.webp" alt="" decoding="async">${CENAS[nome].map(([peca, x, e, z, texto]) => {
    const w = 3.945 * e / L;
    return texto && `<svg viewBox="0 0 150 130" aria-hidden="true" style="left:${((x - w * 0.55 / 1.5) * 100).toFixed(2)}%;top:${((base - 2.4985 * e + z * Math.sin(Math.PI / 15)) / A * 100).toFixed(2)}%;width:${(w * 100).toFixed(2)}%">${arte(peca, texto)}</svg>`;
  }).join("")}</span>`;
};

const pagina = (nome, titulo, corpo) => `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titulo}</title><link rel="stylesheet" href="exemplo.css"></head>
<body data-pagina="${nome}">
${LOGO_DA_ARTE}
<div class="barra-exemplo"><b>Exemplo</b><nav>${[["inicio", "Início"], ["empresas", "Empresas"], ["produto", "Produto"]].map(([p, n]) => `<a href="${p}.html"${p === nome ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav><span class="letras"><span>Letra</span>${[1, 2, 3].map(n => `<button type="button" data-letra="${n}">${n}</button>`).join("")}</span></div>
<p class="avisos"><span>10% de desconto no Pix</span><span>Valor especial a partir de 10 unidades</span><span>Retirada grátis na Asa Norte</span></p>
<header class="topo"><a href="inicio.html" class="marca" aria-label="Arte Canecas, início">${LOGO}</a>
<nav class="menu"><a href="empresas.html" class="menu-empresas"${nome === "empresas" ? ' aria-current="page"' : ""}>Para empresas</a><a href="inicio.html#tipos">Canecas</a><a href="inicio.html#tipos">Garrafas</a><a href="inicio.html#tipos">Xícaras</a><a href="inicio.html#tipos">Copos</a><a href="inicio.html#presentes">Presentes</a><a href="inicio.html#brasilia">Brasília</a></nav>
<span class="topo-icones"><svg viewBox="0 0 24 24" role="img" aria-label="Buscar"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><svg viewBox="0 0 24 24" role="img" aria-label="Minha conta"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg><svg viewBox="0 0 24 24" role="img" aria-label="Sacola"><path d="M5 8h14l1 13H4z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg></span></header>
<main>${corpo}</main>
<footer class="rodape"><div class="envolve"><div>${LOGO}<p>Canecas, garrafas e brindes personalizados em Brasília.</p></div>
<div><h2>Loja</h2><a href="empresas.html">Para empresas</a><a href="inicio.html#tipos">Produtos</a><a href="inicio.html#presentes">Presentes</a></div>
<div><h2>Fale com a gente</h2><span>WhatsApp (61) 99692-7401</span><span>arte.canecasbsb@gmail.com</span><span>@arte.canecasbsb</span></div>
<div><h2>Onde estamos</h2><span>CLN 215, Bloco B, Sala 210</span><span>Asa Norte, Brasília/DF</span></div>
<p class="rodape-fim">Arte Canecas, CNPJ 53.393.446/0001-90</p></div></footer>
<script src="exemplo.js"></script>
</body></html>`;

const PASSOS = [["Você manda a marca", "Diga a peça, a quantidade e a data. O arquivo do logo vai no WhatsApp."], ["A Janaina mostra a arte", "Você vê como fica na peça e aprova antes de produzir."], ["Você recebe pronto", "Entrega em todo o Brasil ou retirada na Asa Norte."]];
const passos = `<section class="envolve passos"><h2>Como funciona o pedido em quantidade</h2><ol>${PASSOS.map(([t, x]) => `<li><h3>${t}</h3><p>${x}</p></li>`).join("")}</ol></section>`;

const TIPOS = [["Canecas", "caneca-alcapreta", "Rafael"], ["Garrafas e térmicos", "termica-breu", "logo"], ["Vidros e copos", "chopp", "Tião"], ["Xícaras e kits", "xicara-preta", "Café"], ["Botons e chaveiros", "botton", "logo"], ["Escritório", "mousepad-retangular", "logo"]];
const MAIS = [["Caneca alça e dentro colorida", "325 ml", 45, "caneca-alcapreta", "Marcos"], ["Garrafa inox prata", "500 ml", 60, "garrafa-inox", "logo"], ["Caneca 100% preta", "325 ml", 50, "caneca-preta", "logo"], ["Caneca porcelana branca", "325 ml", 40, "caneca-branca", "Júlia"], ["Copo térmico com encaixe para carro", "750 ml", 110, "termico", "Diego"], ["Caneca de chopp", "445 ml", 60, "chopp", "Pai"], ["Caneca inox com tampa", "250 ml", 60, "inox", "logo"], ["Garrafa térmica", "500 ml", 120, "termica-branca", "Helena"]];
const cartao = ([nome, medida, preco, peca, texto]) => `<a class="cartao" href="produto.html"><span class="cartao-foto">${P(peca, texto)}</span><strong>${nome}</strong><small>${medida}</small><b>${real(preco * 0.9)} <i>no Pix</i></b><small>${real(preco)} em 3x sem juros</small></a>`;
const MOMENTOS = [["Casamento", "torre", "L e P"], ["Dia dos Pais", "chopp", "Pai"], ["Dia das Mães", "xicara-branca", "Mãe"], ["Professores", "caneca-verde", "Profe"], ["Aniversário", "presente", ""], ["Namorados", "caneca-vermelha", "Nós"]];

const SLIDES = [
  ["grafite", "Canecas e brindes com a sua marca", "Produção personalizada em Brasília, com entrega em todo o Brasil.", [["Pedir orçamento", "empresas.html"], ["Ver produtos", "#tipos"]]],
  ["cinza", "Kits para equipes e eventos", "Canecas, garrafas e botons com o logo da empresa.", [["Montar um kit", "empresas.html"]]],
  ["terra", "Uma caneca com o nome de quem vai ganhar", "Nome, frase ou foto, a partir de uma unidade.", [["Personalizar", "produto.html"]]],
];
const inicio = `
<section class="banner" aria-roledescription="carrossel" aria-label="Destaques">${SLIDES.map(([tom, titulo, frase, botoes], i) => `<article class="slide tom-${tom}${i ? "" : " ativo"}" aria-label="${i + 1} de ${SLIDES.length}"${i ? " inert" : ""}>${cena(`bannerD_${tom}`)}${cena(`bannerM_${tom}`)}<div class="slide-texto"><${i ? "h2" : "h1"}>${titulo}</${i ? "h2" : "h1"}><p>${frase}</p><div class="botoes">${botoes.map(([n, u], k) => `<a class="botao${k ? " vazado" : ""}" href="${u}">${n}</a>`).join("")}</div></div></article>`).join("")}
<div class="pontos">${SLIDES.map((_, i) => `<button type="button" aria-label="Destaque ${i + 1}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div></section>
<section class="envolve" aria-labelledby="emp"><div class="cabeca"><h2 id="emp">Para empresas</h2><a class="ligar" href="empresas.html">Pedir orçamento</a></div>
<ul class="usos">${[["equipe", "Para a equipe", "Canecas, garrafas e mousepads para o dia a dia."], ["eventos", "Para eventos", "Botons, ímãs e chaveiros abridores, leves de distribuir."], ["clientes", "Para clientes", "Xícaras, copos e térmicas, com caixa de presente se quiser."]].map(([c, t, x]) => `<li>${cena(`cartao3_${c}`)}<h3>${t}</h3><p>${x}</p></li>`).join("")}</ul></section>
${passos}
<section class="envolve" id="tipos"><h2>Escolha a peça</h2><div class="pilulas">${TIPOS.map(([n, p, t], i) => `<a href="produto.html" class="pil${i % 2 ? " vira" : ""}"><span class="pil-peca">${P(p, t)}</span><b>${n}</b></a>`).join("")}</div></section>
<section class="envolve"><h2>Mais pedidas</h2><div class="grade">${MAIS.map(cartao).join("")}</div></section>
<section class="envolve" id="presentes"><h2>Presentes</h2><p class="apoio">Uma peça só também leva nome, frase ou foto.</p><div class="momentos">${MOMENTOS.map(([n, p, t]) => `<a href="produto.html"><span>${P(p, t)}</span><b>${n}</b></a>`).join("")}</div></section>
<section class="banner brasilia" id="brasilia"><article class="slide tom-claro ativo">${cena("bannerD_claro")}${cena("bannerM_claro")}<div class="slide-texto"><h2>Ipês de Brasília</h2><p>Feitos à mão em fio náutico, com base de madeira.</p><div class="botoes"><a class="botao" href="produto.html">Ver a coleção</a></div></div></article></section>`;

const PARA_EMPRESA = [["Caneca porcelana branca", 40, "caneca-branca", "logo"], ["Caneca 100% preta", 50, "caneca-preta", "logo"], ["Garrafa inox prata", 60, "garrafa-inox", "logo"], ["Garrafa térmica", 120, "termica-branca", "logo"], ["Copo térmico para carro", 110, "termico", "logo"], ["Caneca inox com tampa", 60, "inox", "logo"], ["Mousepad", 25, "mousepad-retangular", "logo"], ["Chaveiro abridor", 12, "abridor", "logo"]];
const empresas = `
<section class="envolve pedido"><div><h1>Brindes com a marca da sua empresa</h1><p>Diga o que você precisa. A Janaina responde no WhatsApp com o valor e a prévia da arte.</p>
${cena("capa_empresa")}</div>
<form id="orcamento"><h2>Pedir orçamento</h2>
<label>Empresa<input name="empresa" autocomplete="organization" placeholder="Nome da empresa"></label>
<label>Seu nome<input name="nome" autocomplete="name" placeholder="Quem vai receber a resposta"></label>
<fieldset><legend>O que você quer?</legend><div class="escolhas">${["Canecas", "Garrafas", "Copos", "Xícaras", "Botons e chaveiros", "Mousepads", "Kits", "Quero uma sugestão"].map((x, i) => `<label><input type="checkbox" name="peca" value="${x}"${i ? "" : " checked"}><span>${x}</span></label>`).join("")}</div></fieldset>
<div class="dois"><label>Quantidade<input name="quantidade" type="number" min="1" inputmode="numeric" value="50"></label><label>Para quando?<input name="data" type="date"></label></div>
<label>Mais algum detalhe?<textarea name="detalhe" rows="2" placeholder="Opcional"></textarea></label>
<button class="botao" type="submit">${ZAP}Enviar pelo WhatsApp</button><p class="dica">O logo você manda na conversa, em PDF, PNG ou foto.</p>
<div class="mensagem" aria-live="polite"><b>Assim chega para a Janaina</b><p></p></div></form></section>
<section class="envolve"><div class="cabeca"><h2>Peças que saem bem com logo</h2><p>Valor de uma unidade. A partir de 10, a Janaina passa o valor especial.</p></div><ul class="catalogo">${PARA_EMPRESA.map(([n, v, p, t]) => `<li><span>${P(p, t)}</span><b>${n}</b><small>${real(v)}</small></li>`).join("")}</ul></section>
${passos}`;

const CORES = [["Preto", "caneca-alcapreta", "#1D1D1C"], ["Azul", "caneca-azul", "#2F62B5"], ["Verde", "caneca-verde", "#3E8B57"], ["Vermelho", "caneca-vermelha", "#C23A36"], ["Amarelo", "caneca-amarela", "#EFC02E"], ["Laranja", "caneca-laranja", "#E5793A"]];
const produto = `
<section class="envolve produto"><div class="produto-foto"><div class="palco">${CORES.map(([, p], i) => P(p, "Rafael", i ? "display:none" : "")).join("")}</div></div>
<div class="produto-lado"><h1>Caneca alça e dentro colorida</h1><p class="apoio">Porcelana, 325 ml</p><p class="preco"><b>${real(40.5)}</b> no Pix<small>${real(45)} em até 3x de ${real(15)} sem juros</small></p>
<fieldset><legend>Cor da alça: <b id="nome-da-cor">Preto</b></legend><div class="cores">${CORES.map(([n, , h], i) => `<label title="${n}"><input type="radio" name="cor" value="${n}"${i ? "" : " checked"}><span style="--c:${h}"></span><i>${n}</i></label>`).join("")}</div></fieldset>
<fieldset><legend>O que vai na caneca?</legend><div class="modo"><label><input type="radio" name="modo" value="nome" checked><span>Nome ou frase</span></label><label><input type="radio" name="modo" value="logo"><span>Logo ou foto</span></label></div>
<label class="campo-nome">Escreva aqui<input id="nome" maxlength="14" value="Rafael" autocomplete="off"></label><label class="campo-logo" hidden><input id="logo" type="file" accept="image/png,image/jpeg,image/webp"><span>Escolher imagem</span></label></fieldset>
<label class="confere"><input type="checkbox"><span>Conferi o texto, a cor e a posição da arte.</span></label>
<div class="compra"><label>Quantidade<input id="qtd" type="number" min="1" value="1" inputmode="numeric"></label><a class="botao" href="#" id="comprar">Comprar</a></div>
<p class="volume" hidden>A partir de 10 unidades o valor é especial. <a href="empresas.html">Pedir orçamento</a></p>
<ul class="prazos"><li>A produção e a entrega têm prazos separados.</li><li>Retirada grátis na Asa Norte.</li><li>Pix com 10% de desconto ou cartão em até 3x sem juros.</li></ul></div></section>
<section class="envolve"><h2>Combina com</h2><div class="grade">${[MAIS[2], MAIS[1], MAIS[6], MAIS[3]].map(cartao).join("")}</div></section>`;

for (const p of usadas) await preparar(p);
for (const [n, t, c] of [["inicio", "Arte Canecas (exemplo)", inicio], ["empresas", "Para empresas (exemplo)", empresas], ["produto", "Caneca (exemplo)", produto]]) fs.writeFileSync(path.join(AQUI, `${n}.html`), montar(pagina(n, t, c)));
console.log([...usadas].length, "peças");
