const { test } = require("node:test");
const assert = require("node:assert/strict");
const { descricaoDoProduto, textosDaCategoria } = require("../lib/textos-do-google.js");

const COM_ARTE = { personalizacao: { ativa: true, campos: { nome: { ativo: true }, frase: { ativo: true } }, fotos: { max: 8 } } };
const SO_NOME = { personalizacao: { ativa: true, campos: { nome: { ativo: true }, frase: { ativo: false } }, fotos: { max: 0 } } };
const SEM_ARTE = { personalizacao: { ativa: false } };

test("a descrição diz só o que a peça aceita", () => {
  assert.equal(descricaoDoProduto({ nome: "Quebra-cabeça personalizado", config: COM_ARTE }), "Quebra-cabeça personalizado. Personalize com nome, frase ou fotos e veja a prévia antes de comprar. Enviamos de Brasília para todo o Brasil.");
  assert.match(descricaoDoProduto({ nome: "Toalhinha de lavabo", medida: "bordado com nome", config: SO_NOME }), /^Toalhinha de lavabo \(bordado com nome\)\. Personalize com nome e veja/);
  assert.equal(descricaoDoProduto({ nome: "Mini coador", config: SEM_ARTE }), "Mini coador. Enviamos de Brasília para todo o Brasil.");
});

test("descrição escrita no painel vence, e a longa fica como ela escreveu", () => {
  const longa = "Texto da Janaina. ".repeat(10).trim();
  assert.equal(descricaoDoProduto({ nome: "Caneca", descricao: longa, config: COM_ARTE }), longa);
  assert.match(descricaoDoProduto({ nome: "Caneca", descricao: "Caneca de plástico", config: COM_ARTE }), /^Caneca de plástico\. Personalize/);
});

test("categoria só promete nome e foto quando todas as peças aceitam", () => {
  const sim = { personalizavel: true }, nao = { personalizavel: false };
  assert.equal(textosDaCategoria({ categoria: { nome: "Canecas", slug: "canecas", grupo: "tipo" }, total: 2, produtos: [sim, sim] }).titulo, "Canecas com nome, frase ou foto — Arte Canecas");
  assert.equal(textosDaCategoria({ categoria: { nome: "Acessórios", slug: "acessorios", grupo: "tipo" }, total: 2, produtos: [sim, nao] }).titulo, "Acessórios — Arte Canecas");
  assert.equal(textosDaCategoria({ categoria: { nome: "Dia das Mães", slug: "dia-das-maes", grupo: "ocasiao" }, total: 1, produtos: [sim] }).titulo, "Presentes personalizados para o Dia das Mães — Arte Canecas");
  assert.match(textosDaCategoria({ categoria: { nome: "Natal", slug: "natal", grupo: "ocasiao" }, total: 1, produtos: [sim] }).descricao, /^1 presente para Natal\./);
  assert.doesNotMatch(textosDaCategoria({ categoria: { nome: "Embalagens", slug: "embalagens", grupo: "tipo" }, total: 1, produtos: [nao] }).descricao, /Personalize/);
});
