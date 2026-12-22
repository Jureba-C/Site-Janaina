const crypto = require("node:crypto");
const sharp = require("sharp");
const regras = require("../js/regras-produto.js");
const lojaSsr = require("./loja-ssr.js");
const { buildZip } = require("./xlsx.js");
const { textoEmCurvas } = require("./texto-em-curvas.js");
const { fotosDaPersonalizacao } = require("./itens-pedido.js");

const LARGURA_DA_PREVIA = 1400;

function dataUrl(mime, dados){
  return `data:${mime};base64,${dados.toString("base64")}`;
}

function extensao(mime){
  return { "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg" }[mime] || "jpg";
}

function posicaoDaFoto({ id, x = 0, y = 0, zoom = 1, giro = 0, espelho = false }){
  return { id, x, y, zoom, giro_graus: giro, espelhada: espelho };
}

function metadadosDoItem({ pedido, indice, item, bruto, arquivos }){
  const { config, escolhas } = item;
  const pers = escolhas.personalizacao || {};
  const propria = pers.estampaPropria || null;
  const medida = regras.medidaDaPeca(config, escolhas);
  const temTexto = Boolean(pers.nome || pers.frase || pers.data);
  return {
    pedido: pedido.external_reference,
    item: indice + 1,
    pago_em: pedido.pago_em ? new Date(pedido.pago_em).toISOString() : null,
    arte_aprovada_em: pedido.arte_aprovada_em ? new Date(pedido.arte_aprovada_em).toISOString() : null,
    sku: bruto.sku || config.codigo || String(item.id),
    produto: item.name,
    quantidade: Number(item.qty) || 1,
    variante: (config.variacoes || []).map(grupo => {
      const opcao = grupo.opcoes.find(o => o.id === escolhas.variacoes?.[grupo.id]);
      return opcao ? { grupo: grupo.nome, id: opcao.id, nome: opcao.nome, hex: opcao.hex || null } : null;
    }).filter(Boolean),
    adicionais: (config.adicionais || []).filter(a => (escolhas.adicionais || []).includes(a.id)).map(a => ({ id: a.id, nome: a.nome })),
    texto: { nome: pers.nome || "", frase: pers.frase || "", data: pers.data || "" },
    fonte: temTexto && pers.letra ? { id: pers.letra, nome: regras.nomeDaLetra(pers.letra) } : null,
    cor_do_texto: temTexto ? { id: pers.corTexto || "automatica", nome: regras.nomeDaCorDoTexto(pers.corTexto) || "Automática", hex: regras.tintaDoTexto(config, escolhas) } : null,
    estilo_da_arte: pers.arte || null,
    fotos: (pers.fotos || []).map(posicaoDaFoto),
    estampa: propria
      ? { ...propria, foto: propria.foto ? propria.foto.id : null }
      : pers.estampa ? { id: pers.estampa } : null,
    qualidade_das_imagens: (bruto.qualidade || []).map(({ id, onde, largura, altura, ppp, nivel }) => ({ id, onde, largura, altura, ppp, nivel })),
    aceitou_resolucao_baixa: pers.aceiteResolucao === true,
    observacao: pers.observacoes || "",
    aprovar_no_whatsapp: pers.aprovarWhatsApp === true,
    area_de_impressao_mm: { largura: medida.largura, altura: medida.altura },
    accepted_terms_at: bruto.aceite?.accepted_terms_at || null,
    terms_version: bruto.aceite?.terms_version || null,
    arquivos,
  };
}

async function previaEmPng(svg){
  return sharp(Buffer.from(textoEmCurvas(svg)), { unlimited: true }).resize({ width: LARGURA_DA_PREVIA }).png().toBuffer();
}

async function arquivosDoPacote({ pedido, indice, item, bruto, lerFoto, svgDeProducao, estampaDaLoja, estampaDaPrevia }){
  const { config, escolhas } = item;
  const arquivos = [{ name: "arte-para-producao.svg", content: Buffer.from(svgDeProducao) }];
  const fotos = {};
  const faltando = [];
  for(const [i, id] of fotosDaPersonalizacao(escolhas).entries()){
    const dados = lerFoto(id);
    if(!dados){ faltando.push(id); continue; }
    arquivos.push({ name: `originais/foto-${i + 1}-${id.slice(0, 8)}.jpg`, content: dados });
    fotos[id] = dataUrl("image/jpeg", dados);
  }
  if(estampaDaLoja) arquivos.push({ name: `originais/estampa.${extensao(estampaDaLoja.mime)}`, content: Buffer.from(estampaDaLoja.data) });

  const lados = config.personalizacao?.verso && escolhas.personalizacao?.frase ? ["frente", "verso"] : ["frente"];
  for(const lado of lados){
    const svg = lojaSsr.svgDoItem({ tipo: "previa", config, escolhas, lado, fotos, estampa: estampaDaPrevia });
    arquivos.push({ name: `previa/${lado}.png`, content: await previaEmPng(svg) });
  }

  const lista = arquivos.map(a => ({ nome: a.name, bytes: a.content.length, sha256: crypto.createHash("sha256").update(a.content).digest("hex") }));
  const metadados = { ...metadadosDoItem({ pedido, indice, item, bruto, arquivos: lista }), fotos_apagadas: faltando };
  arquivos.push({ name: "dados.json", content: Buffer.from(JSON.stringify(metadados, null, 2)) });
  return arquivos;
}

async function montarPacote(dados){
  return buildZip(await arquivosDoPacote(dados));
}

function fichaDaPeca(peca, entrega){
  return [
    ["Quantidade", peca.qtd], ["Produto", peca.produto], ["Cor ou modelo", peca.variacao], ["Adicionais", peca.adicionais],
    ["Nome", peca.nome], ["Frase", peca.frase], ["Data", peca.data], ["Letra", peca.letra], ["Cor do texto", peca.corTexto],
    ["Estampa", peca.estampa], ["Impressão", peca.medida], ["Recado da cliente", peca.observacoes],
    ["Atenção", peca.resolucaoBaixa ? "foto pequena, a cliente aceitou o risco" : ""], ["Entrega", entrega],
  ].filter(([, valor]) => valor).map(([rotulo, valor]) => `${rotulo}: ${valor}`).join("\r\n") + "\r\n";
}

module.exports = { arquivosDoPacote, fichaDaPeca, montarPacote, metadadosDoItem };
