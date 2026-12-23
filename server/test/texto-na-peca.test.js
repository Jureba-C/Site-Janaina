const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
process.env.DB_PATH = path.join(os.tmpdir(), `texto-na-peca-${process.pid}.db`);
const test = require("node:test");
const assert = require("node:assert/strict");
const fontkit = require("fontkit");
const regras = require("../js/regras-produto.js");
const { effectiveProduct, DESCRICOES, PRODUCTS } = require("../lib/catalogo.js");
const { svgDaArteSemFontes } = require("../lib/loja-ssr.js");
const { larguraDoTexto } = require("../lib/texto-em-curvas.js");

const LETRAS = ["cursiva", "classica", "delicada", "moderna", "limpa"];
const UM_DE_CADA_MOLDE = [1, 32, 29, 40, 53, 63];
const NOMES = ["Tom & Léo", "Maria Eduarda & João", "M".repeat(20)];
const FRASES = ["Obrigada por tanto amor e carinho em todos esses anos, vovó!", "M".repeat(60)];

function escolhasCom(config, dados){
  const escolhas = regras.escolhasPadrao({ config });
  escolhas.personalizacao = { ...escolhas.personalizacao, arte: "nome", ...dados };
  return escolhas;
}

function maiorLinha(svg){
  let maior = 0;
  for(const [, atributos, miolo] of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)){
    const a = Object.fromEntries([...atributos.matchAll(/([a-z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
    const tamanho = Number(a["font-size"]);
    for(const [, linha] of miolo.matchAll(/<tspan[^>]*>([^<]*)</g)){
      maior = Math.max(maior, larguraDoTexto(linha.replace(/&amp;/g, "&"), { familia: a["font-family"], peso: a["font-weight"], estilo: a["font-style"], tamanho, espaco: parseFloat(a["letter-spacing"]) * tamanho }));
    }
  }
  return maior;
}

test("nome e frase cabem na área de impressão em todo molde e letra", () => {
  for(const id of UM_DE_CADA_MOLDE){
    const { config } = effectiveProduct(id, new Map());
    for(const letra of LETRAS){
      const casos = [...NOMES.map(nome => [{ nome, letra }, "frente"]), ...FRASES.map(frase => [{ frase, letra }, "verso"])];
      for(const [dados, lado] of casos){
        const escolhas = escolhasCom(config, dados);
        const guias = regras.guiasDaPeca(config, escolhas);
        const livre = guias.volta ? regras.areaDaArte(config).largura : (guias.largura - 2 * guias.seguranca) / regras.milimetrosPorUnidade(config, escolhas);
        const maior = maiorLinha(svgDaArteSemFontes({ config, escolhas, lado, fotos: {} }));
        assert.ok(maior > 0 && maior <= livre + 0.5, `produto ${id}, ${letra}, ${JSON.stringify(dados)}: ${maior.toFixed(1)} de ${livre.toFixed(1)}`);
      }
    }
  }
});

test("só passa texto que as letras da loja sabem escrever", () => {
  const produto = effectiveProduct(1, new Map());
  const validar = nome => regras.validarEscolhas(produto, escolhasCom(produto.config, { nome }), 1).erros.join(" ");
  assert.match(validar("Ana ❤️ João 😀"), /❤ 😀 não saem na impressão/);
  assert.match(validar("Łucja"), /Ł não sai na impressão/);
  assert.doesNotMatch(validar("José & D’Ávila, “Zoë” 2027!"), /impressão/);
  assert.equal(regras.validarEscolhas(produto, escolhasCom(produto.config, { nome: "Joa\u0303o" }), 1).escolhas.personalizacao.nome, "João");
});

test("todo sinal aceito existe em todas as fontes do arquivo de produção", () => {
  const pasta = path.join(__dirname, "../lib/fontes");
  for(const arquivo of fs.readdirSync(pasta).filter(a => a.endsWith(".ttf"))){
    const fonte = fontkit.openSync(path.join(pasta, arquivo));
    for(let c = 0x20; c < 0x2200; c++){
      const sinal = String.fromCodePoint(c);
      if(/[\s\p{C}]/u.test(sinal) || regras.sinaisQueNaoImprimem(sinal).length) continue;
      assert.ok(fonte.hasGlyphForCodePoint(sinal.normalize("NFC").codePointAt(0)), `${arquivo} não tem ${sinal} (${c.toString(16)})`);
    }
  }
});

test("cada descrição do catálogo pertence a um produto que existe", () => {
  const nomes = new Set(Object.values(PRODUCTS).map(p => p.name));
  for(const nome of Object.keys(DESCRICOES)) assert.ok(nomes.has(nome), nome);
  assert.match(effectiveProduct(32, new Map()).description, /ideal para empilhar/);
});
