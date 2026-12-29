const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const RAIZ = path.join(__dirname, "..", "..");
const ORIGEM = path.join(RAIZ, "img", "prateleira");
const DESTINO = path.join(RAIZ, "loja", "src", "modelo", "borradas.json");

const nomesDasBorradas = () => fs.readdirSync(ORIGEM).filter(f => f.endsWith(".webp") && !/^((larga|verso|fita|vestida)-|flor_)/.test(f)).map(f => f.slice(0, -5)).sort();

const larguraDoBorrao = nome => (/^(parede[DC]|salao|presente|mostra)/.test(nome) ? 56 : 32);

async function gerarBorradas(){
  const borradas = {};
  for(const nome of nomesDasBorradas()){
    const imagem = sharp(path.join(ORIGEM, `${nome}.webp`));
    const { width, height } = await imagem.metadata();
    const miniatura = await imagem.resize(larguraDoBorrao(nome)).webp({ quality: 24, alphaQuality: 40, effort: 6 }).toBuffer();
    borradas[nome] = [miniatura.toString("base64"), Number((width / height).toFixed(3))];
  }
  fs.writeFileSync(DESTINO, JSON.stringify(borradas, null, 1) + "\n");
}

module.exports = { gerarBorradas, nomesDasBorradas };

if(require.main === module) gerarBorradas();
