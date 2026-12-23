import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { stripTypeScriptTypes } from "node:module";
const AQUI = import.meta.dirname, RAIZ = path.join(AQUI, "../../../../server");
const formas = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(fs.readFileSync(path.join(RAIZ, "loja/src/modelo/formas.ts"), "utf8"))));
const CENAS = { cartao: [2.9, 2.75, 2.38], palco: [4.1, 3.56, 3.05], trio: [6.4, 3.8, 3.3] };
const IMG = "../../../../server/img/";
let n = 0;
const lugar = (cena, centro, escala) => { const [L, A, B] = CENAS[cena], w = (3.945 * escala) / L; return [centro - (w * 0.55) / 1.5, (B - 2.4985 * escala) / A, w].map(v => (v * 100).toFixed(2) + "%"); };
const nomeNaPeca = (peca, nome) => (formas.corposNaTela(peca) ?? []).map(({ cx, cy, raio, queda, altura }) => {
  const largura = Array.from(nome).reduce((s, l) => s + (/[MWmw]/.test(l) ? 1.9 : /\p{Lu}/u.test(l) ? 1.6 : 1), 0);
  const letra = Math.min(26, 9 + raio * 0.54, altura * 0.62, (raio * 1.72) / (largura * 0.47)), y = cy - queda + letra * 0.2, id = `arco${n++}`;
  return `<path id="${id}" d="M${cx - raio} ${y}A${raio} ${queda} 0 0 0 ${cx + raio} ${y}" fill="none"/><text style="font-size:${letra.toFixed(1)}px"><textPath href="#${id}" startOffset="50%">${nome}</textPath></text>`;
}).join("");
const cena = (tipo, cor, pecas, classe) => `<div class="cena ${classe}"><div class="quadro ${tipo}"><img class="fundo" src="${IMG}prateleira/${tipo}_${cor}.webp" alt="">${pecas.map(([p, t, c, e]) => { const [x, y, w] = lugar(tipo, c, e); return `<span class="peca" style="left:${x};top:${y};width:${w}"><img src="${IMG}prateleira/larga-${p}.webp" alt=""><svg viewBox="0 0 150 130">${t ? nomeNaPeca(p, t) : ""}</svg></span>`; }).join("")}</div></div>`;
const cabeca = titulo => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo}</title><link rel="stylesheet" href="../../../../server/css/fonts.css"><link rel="stylesheet" href="exemplo.css"></head>`;
const olho = `<button type="button" class="olho" aria-label="Mostrar senha"><svg viewBox="0 0 24 24"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg></button>`;
const campo = (id, rotulo, tipo, extra = "", ao = "") => `<div class="campo"><div class="rotulo"><label for="${id}">${rotulo}</label>${ao}</div><span class="caixa"><input id="${id}" type="${tipo}" ${extra}>${tipo === "password" ? olho : ""}</span></div>`;
const DUAS = [["caneca-amarela", "Olá", .29, 0.98], ["caneca-rosa", "Marina", .64, 1.16]];
const entrar = `${cabeca("Entrar")}<body class="entrar"><header><a class="voltar" href="#"><svg viewBox="0 0 24 24"><path d="M14.500 5 8 12l6.500 7"/></svg>Voltar</a><img src="${IMG}logo.svg" alt="Arte Canecas"></header><main>${cena("palco", "rosa", [["caneca-rosa", "Marina", .5, 1]], "so-largo")}${cena("trio", "rosa", DUAS, "so-celular")}<div class="lado"><div class="miolo">
<section id="login"><h1>Entrar</h1><p class="apoio">Acompanhe seus pedidos e avalie suas peças.</p><form>${campo("e1", "E-mail", "email", 'autocomplete="email"')}${campo("s1", "Senha", "password", "", `<a href="#">Esqueci a senha</a>`)}<button class="botao" type="button">Entrar</button></form><p class="outro">Ainda não tem conta? <a href="#criar">Criar conta</a></p></section>
<section id="criar"><h1>Criar conta</h1><p class="apoio">Com ela você acompanha seus pedidos.</p><form>${campo("n2", "Nome completo", "text")}${campo("e2", "E-mail", "email")}<div class="dupla">${campo("c2", "CPF", "text", 'placeholder="000.000.000-00"')}${campo("s2", "Senha", "password", 'aria-describedby="d2"')}</div><small id="d2">Pelo menos 10 letras ou números.</small><label class="aceite"><input type="checkbox"><span>Li e concordo com a <a href="#">Política de Privacidade</a>.</span></label><button class="botao" type="button">Criar minha conta</button></form><p class="outro">Já tem conta? <a href="#login">Entrar</a></p></section>
<p class="ajuda">Precisa de ajuda? <a href="#">Chame no WhatsApp</a></p></div></div></main></body></html>`;
const PASSOS = [
  ["cartao", "rosa", [["caneca-rosa", "Marina", .47, .84]], "Você monta", "Escolhe a peça e a cor e escreve o nome. A prévia muda na hora."],
  ["cartao", "creme", [["garrafa-rosa", "Bia", .5, .84]], "A Janaina confere a arte", "Ela ajusta à mão e, se você quiser, mostra no WhatsApp antes de fazer."],
  ["cartao", "rosa", [["presente", "", .5, .84]], "Chega até você", "Enviamos para todo o Brasil, ou você retira na Asa Norte."],
];
const como = `${cabeca("Como funciona")}<body class="inicio"><section class="como"><div class="como-topo"><h2>Do seu jeito, em três passos</h2></div><ol>${PASSOS.map(([t, c, p, a, b]) => `<li>${cena(t, c, p, "passo-cena")}<div><h3>${a}</h3><p>${b}</p></div></li>`).join("")}</ol><a class="botao" href="#">Montar a minha caneca</a></section></body></html>`;
fs.writeFileSync(path.join(AQUI, "entrar.html"), entrar);
fs.writeFileSync(path.join(AQUI, "como-funciona.html"), como);
const pedir = createRequire(path.join(RAIZ, "package.json")), { chromium } = pedir("playwright"), sharp = pedir("sharp");
const nav = await chromium.launch();
const foto = async (arquivo, w, h) => { const p = await nav.newPage({ viewport: { width: w, height: h } }); await p.goto("file://" + path.join(AQUI, arquivo).replace(/%/g, "%25").replace("#", "#")); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); const m = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]); console.log(arquivo, w, h, m.join("x")); const b = await p.screenshot({ fullPage: true }); await p.close(); return b; };
const junta = async (nome, l) => { const ms = await Promise.all(l.map(b => sharp(b).metadata())); const H = Math.max(...ms.map(m => m.height)); let x = 0; const c = l.map((input, i) => { const o = { input, left: x, top: 0 }; x += ms[i].width + 30; return o; }); await sharp({ create: { width: x - 30, height: H, channels: 3, background: "#8d8d8d" } }).composite(c).webp({ quality: 88 }).toFile(path.join(AQUI, nome)); };
const [a, b, c, d, e, f] = await Promise.all([foto("entrar.html", 390, 844), foto("entrar.html#criar", 390, 844), foto("entrar.html", 1440, 800), foto("entrar.html#criar", 1440, 800), foto("como-funciona.html", 390, 844), foto("como-funciona.html", 1440, 700), foto("entrar.html", 1366, 650), foto("entrar.html#criar", 1366, 650), foto("entrar.html#criar", 360, 740)]);
await junta("entrar-celular.webp", [a, b]); await junta("entrar-computador.webp", [c, d]); await junta("como-funciona.webp", [e, f]);
await nav.close();
