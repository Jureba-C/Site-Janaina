const borradas = require("../loja/src/modelo/borradas.json");

const IMAGEM = /(?:<source\s+media="\(max-width:639px\)"\s+srcset="\/?img\/prateleira\/([\w-]+)\.webp[^"]*">\s*)?<img(?=\s)[^>]*?\ssrc="\/?img\/prateleira\/([\w-]+)\.webp[^"]*"[^>]*>/g;

const fundo = nome => borradas[nome] && `url(data:image/webp;base64,${borradas[nome][0]})`;
const semModo = nome => nome.replace(/^(larga|verso)-/, "mini-");

function comBorrao(html){
  return html.replace(IMAGEM, (inteiro, estreita, nome) => {
    const grande = fundo(semModo(nome));
    if(!grande) return inteiro;
    const pequeno = estreita && fundo(estreita);
    const corte = inteiro.lastIndexOf("<img");
    return `${inteiro.slice(0, corte)}<img style="--borrao:${grande}${pequeno ? `;--borrao-m:${pequeno}` : ""}"${inteiro.slice(corte + 4)}`;
  });
}

module.exports = { comBorrao };
