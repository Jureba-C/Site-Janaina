import fs from "node:fs";
import path from "node:path";

const AQUI = import.meta.dirname, SERVIDOR = path.join(AQUI, "../..");
const FRENTE = 258, VOLTA = 336;
const T = { preto: "#171717", branco: "#FFFFFF", terra: "#C75B24", areia: "#F1E4D3" };
const LOGO = fs.readFileSync(path.join(SERVIDOR, "img/logo.svg"), "utf8").replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$|<title>.*?<\/title>/g, "");
const fonte = (familia, arquivo, extra = "") => `@font-face{font-family:${familia};src:url(data:font/${arquivo.endsWith("ttf") ? "ttf" : "woff2"};base64,${fs.readFileSync(arquivo).toString("base64")});${extra}}`;
const FONTES = fonte("Arch", path.join(SERVIDOR, "css/fonts/archivo.woff2"), "font-weight:100 900;font-stretch:62% 125%") + fonte("Fra", path.join(SERVIDOR, "lib/fontes/fraunces-800.ttf")) + fonte("All", path.join(SERVIDOR, "lib/fontes/allura-400.ttf"));
const logo = (larg, y, cor) => `<svg x="${FRENTE - larg / 2}" y="${y - larg * 0.295}" width="${larg}" height="${larg * 0.59}" viewBox="0 0 190 112" color="${cor}">${LOGO.replace(/#[0-9a-f]{6}\b/gi, "currentColor")}</svg>`;
const fundo = (h, cor) => `<rect width="${VOLTA}" height="${h}" fill="${cor}"/>`;
const texto = (t, y, tam, cor, estilo = "font-family:Arch;font-weight:850;font-stretch:112%;letter-spacing:-.02em", x = FRENTE) => `<text x="${x}" y="${y}" font-size="${tam}" fill="${cor}" text-anchor="middle" style="${estilo}">${t}</text>`;
const cabe = (t, largura, maximo, k = 0.68) => Math.min(maximo, largura / (t.length * k));

function azulejo(h, a, b, c, fundoCor, lado = h / 4) {
  let s = 7, d = fundo(h, fundoCor);
  const sorte = n => (s = (s * 16807) % 2147483647) % n;
  const n = Math.round(VOLTA / lado), l = VOLTA / n;
  for (let i = 0; i < n; i++) for (let j = 0; j * l < h + 0.1; j++) {
    const giro = sorte(4) * 90, tipo = sorte(5), cor = [a, b, c, a][sorte(4)];
    const forma = tipo < 3 ? `<path d="M0 0H${l}A${l} ${l} 0 0 1 0 ${l}Z" fill="${cor}"/>` : tipo === 3 ? `<path d="M0 0H${l}A${l / 2} ${l / 2} 0 0 1 0 0Z" fill="${cor}"/><path d="M0 ${l}H${l}A${l / 2} ${l / 2} 0 0 0 0 ${l}Z" fill="${cor}"/>` : `<rect width="${l}" height="${l}" fill="${cor}"/><circle cx="${l / 2}" cy="${l / 2}" r="${l / 4}" fill="${fundoCor}"/>`;
    d += `<g transform="translate(${(i * l).toFixed(2)} ${(j * l).toFixed(2)}) rotate(${giro} ${l / 2} ${l / 2})">${forma}</g>`;
  }
  return d;
}
const catedral = (x, y, e, cor) => `<g transform="translate(${x} ${y}) scale(${e})" fill="none" stroke="${cor}" stroke-width="1.7" stroke-linecap="round"><path d="M4 74h142M48 74c4-22 12-44 27-66M102 74c-4-22-12-44-27-66M58 74c3-20 8-42 17-66M92 74c-3-20-8-42-17-66M68 74c2-20 4-42 7-66M82 74c-2-20-4-42-7-66M75 8V2M72 5h6M14 74V54h10v20M118 74V44h4v30M126 74V44h4v30M116 44h16"/></g>`;

const ARTES = {
  marca: h => fundo(h, T.branco) + `<rect y="${h * 0.72}" width="${VOLTA}" height="${h}" fill="${T.terra}"/><rect y="${h * 0.67}" width="${VOLTA}" height="${h * 0.022}" fill="${T.preto}"/>` + logo(84, h * 0.36, T.preto),
  marcaEscura: h => fundo(h, "#1B1B1B") + logo(96, h * 0.5, T.branco),
  marcaAltaEscura: h => fundo(h, "#1B1B1B") + logo(128, h * 0.42, T.branco),
  marcaPreta: h => logo(68, h * 0.5, T.preto),
  vidroPreto: (h, nome) => texto(nome, h * 0.56, cabe(nome, 92, 48, 0.56), T.preto, "font-family:Fra"),
  marcaTerra: h => fundo(h, T.terra) + logo(104, h * 0.5, T.branco),
  marcaAlta: h => fundo(h, T.branco) + `<rect y="${h * 0.7}" width="${VOLTA}" height="${h}" fill="${T.terra}"/>` + logo(128, h * 0.36, T.preto),
  azulejo: h => azulejo(h, T.preto, T.terra, "#E9A53A", "#F7F2EA") + `<rect x="${FRENTE - 40}" y="${h * 0.27}" width="80" height="${h * 0.46}" fill="#fff"/>` + logo(62, h * 0.5, T.preto),
  mosaico: (h, nome) => azulejo(h, T.preto, T.terra, "#E9A53A", "#F7F2EA") + (nome ? `<rect x="${FRENTE - 50}" y="${h * 0.3}" width="100" height="${h * 0.4}" fill="#fff"/>` + texto(nome, h * 0.5 + cabe(nome, 88, 30) * 0.35, cabe(nome, 88, 30), T.preto) : ""),
  corrida: (h, nome) => fundo(h, "#17336B") + [["#2F7BD9", 0.02, 0.13], ["#F4B62C", 0.17, 0.035], ["#2F7BD9", 0.77, 0.035], ["#F4B62C", 0.83, 0.13]].map(([c, y, a]) => `<path d="M0 ${h * (y + 0.08)}L${VOLTA} ${h * (y - 0.03)}v${h * a}L0 ${h * (y + 0.08 + a)}Z" fill="${c}"/>`).join("") + texto(nome, h * 0.6, cabe(nome, 116, 42), "#fff", "font-family:Arch;font-weight:900;font-stretch:118%;font-style:oblique 10deg;letter-spacing:-.03em"),
  sol: (h, nome) => fundo(h, "#F7C63B") + Array.from({ length: 13 }, (_, i) => `<circle cx="${i * 28}" cy="${h}" r="${26 - (i % 3) * 5}" fill="${["#E8742C", "#FFF4D6", "#D8512B"][i % 3]}"/>`).join("") + `<circle cx="${FRENTE + 42}" cy="${h * 0.2}" r="13" fill="#FFF4D6"/><circle cx="${FRENTE - 52}" cy="${h * 0.27}" r="8" fill="#E8742C"/>` + texto(nome, h * 0.6, cabe(nome, 104, 46, 0.56), "#7A2A12", "font-family:Fra"),
  brasilia: (h, nome) => fundo(h, "#1E6B4A") + catedral(FRENTE - 50, h * 0.1, 0.67, "#fff") + catedral(FRENTE - 190, h * 0.1, 0.67, "#fff") + `<rect y="${h * 0.9}" width="${VOLTA}" height="${h}" fill="#F2B632"/>` + texto(nome, h * 0.79, cabe(nome, 92, 23), "#fff"),
  listras: (h, nome, cor) => fundo(h, T.branco) + Array.from({ length: 24 }, (_, i) => `<rect x="${i * 14}" width="7" height="${h}" fill="${cor}"/>`).join("") + (nome ? `<rect x="${FRENTE - 50}" y="${h * 0.3}" width="100" height="${h * 0.4}" fill="#fff"/>` + texto(nome, h * 0.5 + cabe(nome, 86, 25) * 0.36, cabe(nome, 86, 25), T.preto) : ""),
  faixa: (h, nome, cor) => fundo(h, cor) + `<rect y="${h * 0.12}" width="${VOLTA}" height="${h * 0.025}" fill="#fff"/><rect y="${h * 0.855}" width="${VOLTA}" height="${h * 0.025}" fill="#fff"/>` + (nome ? texto(nome, h * 0.5 + cabe(nome, 108, 38) * 0.36, cabe(nome, 108, 38), "#fff") : ""),
  coracoes: (h, nome, cor) => fundo(h, "#fff") + Array.from({ length: 60 }, (_, i) => { const x = (i % 15) * 22.4 + (Math.floor(i / 15) % 2) * 11, y = (Math.floor(i / 15) + 0.2) * h / 4; return `<path transform="translate(${x} ${y}) scale(.62)" d="M10 18C2 12 0 8 0 5a5 5 0 0 1 10-1.500a5 5 0 0 1 10 1.500c0 3-2 7-10 13z" fill="${i % 2 ? cor : "none"}" stroke="${cor}" stroke-width="1.6"/>`; }).join("") + (nome ? `<rect x="${FRENTE - 50}" y="${h * 0.28}" width="100" height="${h * 0.42}" fill="#fff"/>` + texto(nome, h * 0.49 + cabe(nome, 86, 34, 0.5) * 0.34, cabe(nome, 86, 34, 0.5), cor, "font-family:Fra") : ""),
  cidade: h => fundo(h, "#fff") + catedral(FRENTE - 75 * h * 0.0085, h * 0.16, h * 0.0085, T.preto),
  ladrilho: (h, nome) => azulejo(h, "#2F62B5", "#17336B", "#F4B62C", "#F7F2EA", 24) + (nome ? `<rect x="${FRENTE - 36}" y="${h * 0.35}" width="72" height="${h * 0.3}" fill="#fff"/>` + texto(nome, h * 0.5 + cabe(nome, 62, 20) * 0.35, cabe(nome, 62, 20), T.preto) : ""),
  cor: (h, nome, cor) => fundo(h, cor) + texto(nome, h * 0.5 + cabe(nome, 74, 30) * 0.35, cabe(nome, 74, 30), "#fff"),
  azulejoCor: (h, _, cor) => azulejo(h, cor, T.preto, cor, "#F7F5F0", h / 3),
  vidro: (h, nome) => texto(nome, h * 0.56, cabe(nome, 92, 48, 0.56), "#fff", "font-family:Fra") + `<path d="M${FRENTE - 42} ${h * 0.68}h84" stroke="#fff" stroke-width="2.500"/>`,
  altaPreta: (h, nome) => `<g transform="rotate(-90 ${FRENTE} ${h / 2})">${texto(nome, h / 2 + cabe(nome, h * 0.5, 56) * 0.35, cabe(nome, h * 0.5, 56), T.preto)}</g>`,
  alta: (h, nome, cor) => fundo(h, cor) + `<g transform="rotate(-90 ${FRENTE} ${h / 2})">${texto(nome, h / 2 + cabe(nome, h * 0.56, 62) * 0.35, cabe(nome, h * 0.56, 62), "#fff")}</g>`,
};
export const desenhar = (arte, proporcao) => {
  const [nome, dizer = "", cor = T.terra] = arte.split("|"), h = VOLTA * proporcao;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2016" height="${Math.round(2016 * proporcao)}" viewBox="0 0 ${VOLTA} ${h.toFixed(3)}"><style>${FONTES}</style>${ARTES[nome](h, dizer, cor)}</svg>`;
};
export const desenharPlana = (arte, proporcao) => {
  const [nome, dizer = "", cor = T.terra] = arte.split("|"), h = 96 * proporcao;
  return `viewBox="${FRENTE - 48} 0 96 ${h.toFixed(3)}" preserveAspectRatio="none"><style>${FONTES}</style>${ARTES[nome](h, dizer, cor)}`;
};
