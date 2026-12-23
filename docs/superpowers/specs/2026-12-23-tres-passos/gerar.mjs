import { createRequire } from "node:module";
import fs from "node:fs";
const R = "/Users/caio/Códigos/Janaina ( Canecas )/server/", req = createRequire(R), { chromium } = req("playwright"), sharp = req("sharp");
const I = "../../../../server/img/", aqui = decodeURIComponent(new URL("./", import.meta.url).pathname);
const CENAS = { salao: [14, 6.9, 6.1], trio: [6.4, 3.8, 3.3] };
let n = 0;
const peca = (cena, img, x, e, dentro = "") => { const [L, A, b] = CENAS[cena]; return `<span class="peca" style="left:${((x + L / 2 - 1.4465 * e) / L * 100).toFixed(2)}%;top:${((b - 2.4985 * e) / A * 100).toFixed(2)}%;width:${(394.5 * e / L).toFixed(2)}%"><img src="${I}${img}" alt="">${dentro}</span>`; };
const nome = (tam = 17) => { n++; return `<svg viewBox="0 0 150 130"><path id="a${n}" d="M14 61.4A31 6.445 0 0 0 76 61.4" fill="none"/><text style="font-size:${tam}px"><textPath href="#a${n}" startOffset="50%">Marina</textPath></text></svg>`; };
const conversa = `<span class="foto"><img src="${I}prateleira/larga-caneca-rosa.webp" alt="">${"NOME"}</span><b>Amei<span>, pode fazer</span>!</b>`;
const cena = (c, k) => `<div class="cena ${c}"><img class="fundo" src="${I}prateleira/${c}_rosa.webp" alt="">
${peca(c, "prateleira/larga-caneca-rosa.webp", k.x1, k.e1, nome())}
${peca(c, "painel/conferencia.webp", k.x2, k.e2, conversa.replace("NOME", nome()))}
${peca(c, "painel/prazo.webp", k.x3, k.e3)}${peca(c, "prateleira/larga-presente.webp", k.x4, k.e4)}
<i style="left:${k.p[0]}%">1</i><i style="left:${k.p[1]}%">2</i><i style="left:${k.p[2]}%">3</i></div>`;
const passos = [["Você monta", "Escolhe a peça e a cor e escreve o nome. A prévia muda na hora."], ["A Janaina confere", "Ela ajusta a arte à mão e, se você quiser, manda no WhatsApp antes de fazer."], ["Chega até você", "Enviamos para todo o Brasil, ou você retira na Asa Norte."]];
const html = `<!DOCTYPE html><html lang="pt-BR"><meta charset="UTF-8"><title>Três passos</title><link rel="stylesheet" href="../../../../server/css/fonts.css"><style>
*{box-sizing:border-box;margin:0}body{font:400 17px/1.45 "Josefin Sans",sans-serif;color:#323230;background:#FFFCF8;-webkit-font-smoothing:antialiased;padding:56px 0}
h2,h3{font-family:Fraunces,serif;font-variation-settings:"SOFT" 100;line-height:1.1;letter-spacing:-.015em;text-wrap:balance}
.como{max-width:1280px;margin:auto;padding:0 20px;text-align:center}
h2{font-size:clamp(31px,3.6vw,50px);font-weight:800;margin-bottom:26px}
.cena{position:relative;overflow:hidden;border-radius:26px;container-type:inline-size}.fundo{display:block;width:100%}
.salao{aspect-ratio:14/6.9}.trio{aspect-ratio:6.4/3.8;display:none}
.peca{position:absolute;aspect-ratio:150/130}.peca>img,.peca>svg,.foto img,.foto svg{position:absolute;inset:0;width:100%;height:100%}
.peca text{font-family:Allura,cursive;fill:#3A2A22;text-anchor:middle}
.foto{position:absolute;left:22.6%;top:18.7%;width:24.8%;aspect-ratio:1.09;border-radius:6%;overflow:hidden}.foto img,.foto svg{inset:auto;left:1%;top:-5%;width:129%;height:auto;aspect-ratio:150/130}
.peca b{position:absolute;left:26.7%;top:54.5%;width:25.7%;translate:0 -42%;text-align:center;font-weight:600;color:#fff;font-size:1.13cqw;line-height:1;white-space:nowrap}
.trio .peca b{font-size:2.9cqw}.trio .peca b span{display:none}
.cena i{position:absolute;bottom:VARD;translate:-50% 50%;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#FFFCF8;color:#8A3D12;font:800 19px/1 Fraunces,serif;font-variation-settings:"SOFT" 100;box-shadow:0 5px 12px -3px rgba(70,25,8,.6),inset 0 0 0 2px #F0D9C6}
ol{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:34px;margin-top:26px}ol i{display:none}
h3{font-size:28px;font-weight:750}p{margin:7px auto 0;max-width:31ch;color:#4A433C;text-wrap:pretty}
.botao{display:inline-flex;align-items:center;justify-content:center;min-height:54px;margin-top:32px;padding:4px 34px;border-radius:99px;background:#9E4A18;color:#FFFCF8;font-weight:600;text-decoration:none}
@media(max-width:759px){body{padding:36px 0}.como{padding:0 16px}h2{margin-bottom:18px}.salao{display:none}.trio{display:block;border-radius:22px}.cena i{width:24px;height:24px;font-size:13px;bottom:VARM}
ol{grid-template-columns:1fr;gap:18px;margin-top:20px;text-align:left}li{display:grid;grid-template-columns:38px 1fr;gap:0 13px}ol i{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#F6E1DE;color:#8A3D12;font:800 19px/1 Fraunces,serif}h3{font-size:22px;padding-top:7px}p{grid-column:2;margin:4px 0 0;max-width:none}.botao{width:100%;margin-top:24px}}
</style><section class="como"><h2>Do seu jeito, em três passos</h2>
${cena("salao", { x1: -4.35, e1: 1.42, x2: 0, e2: 1.5, x3: 3.95, e3: 1.3, x4: 5.8, e4: .8, p: [16.4, 50, 81.4] })}
${cena("trio", { x1: -2.05, e1: .84, x2: 0, e2: .95, x3: 1.9, e3: .72, x4: 2.72, e4: .42, p: [14.5, 50, 82] })}
<ol>${passos.map(([t, d], k) => `<li><i>${k + 1}</i><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol><a class="botao" href="#">Montar a minha caneca</a></section></html>`.replace("VARD", "6.2%").replace("VARM", "5.2%");
fs.writeFileSync(aqui + "tres-passos.html", html);
const nav = await chromium.launch(), f = [];
for (const [w, h] of [[390, 760], [1440, 980]]) { const p = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5 }); await p.goto("file://" + aqui + "tres-passos.html"); await p.waitForTimeout(500); console.log(w, await p.evaluate(() => [document.documentElement.scrollHeight, document.documentElement.scrollWidth])); f.push(await p.screenshot({ fullPage: true })); }
await nav.close();
const m = await Promise.all(f.map(b => sharp(b).metadata())), H = Math.max(...m.map(x => x.height));
await sharp({ create: { width: m[0].width + m[1].width + 40, height: H, channels: 3, background: "#8d8d8d" } }).composite([{ input: f[0], left: 0, top: 0 }, { input: f[1], left: m[0].width + 40, top: 0 }]).webp({ quality: 86 }).toFile(aqui + "tres-passos.webp");
