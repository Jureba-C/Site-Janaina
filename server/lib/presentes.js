const PECAS = [
  "caneca-rosa", "caneca-azul", "caneca-amarela", "caneca-branca", "caneca-preta", "coracao-vermelha",
  "xicara", "xicara-branca", "xicara-marrom", "torre", "azulejo",
  "garrafa-inox", "garrafa-rosa", "copo", "chopp", "botton",
];

const PRODUTO_DA_PECA = {
  "caneca-branca": { id: 1 },
  "caneca-rosa": { id: 2, cor: "rosa" },
  "caneca-azul": { id: 2, cor: "azul" },
  "caneca-amarela": { id: 2, cor: "amarelo" },
  "caneca-preta": { id: 3 },
  "coracao-vermelha": { id: 13 },
  "copo": { id: 25 },
  "chopp": { id: 27 },
  "torre": { id: 31 },
  "xicara": { id: 32 },
  "xicara-branca": { id: 33 },
  "xicara-marrom": { id: 35 },
  "garrafa-inox": { id: 40 },
  "garrafa-rosa": { id: 47 },
  "azulejo": { id: 53 },
  "botton": { id: 65 },
};

const OCASIOES = [
  { slug: "casamento", nome: "Noivos", para: "para os noivos", exemplo: "Os noivos", pecas: ["xicara-branca", "xicara-marrom", "xicara"] },
  { slug: "padrinhos", nome: "Padrinhos", para: "para os padrinhos", exemplo: "Padrinhos", pecas: ["torre", "xicara-marrom", "xicara"] },
  { slug: "dia-das-maes", nome: "Mãe", para: "para a mãe", exemplo: "Mãe", pecas: ["coracao-vermelha", "xicara", "azulejo", "xicara-branca"] },
  { slug: "dia-dos-pais", nome: "Pai", para: "para o pai", exemplo: "Pai", pecas: ["chopp", "caneca-preta", "garrafa-inox"] },
  { slug: "professores", nome: "Professora", para: "para a professora", exemplo: "Professora", pecas: ["garrafa-inox", "caneca-azul", "botton"] },
  { slug: "empresas", nome: "Empresa", para: "para a empresa", exemplo: "Sua marca", pecas: ["botton", "caneca-branca", "garrafa-inox"] },
  { slug: "aniversario", nome: "Aniversário", para: "para o aniversário", exemplo: "Parabéns", pecas: ["azulejo", "caneca-amarela", "copo"] },
  { slug: "namorados", nome: "Namorados", para: "para o seu amor", exemplo: "Meu amor", pecas: ["coracao-vermelha", "azulejo", "copo"] },
];

const IDEIAS_POR_OCASIAO = 4;

function temACor(p, cor){
  return p.config.variacoes.some(g => g.previa === "alca" && g.opcoes.some(o => o.id === cor && !o.esgotado));
}

function ocasioesDePresente(disponiveis, resumo){
  const porId = new Map(disponiveis.map(item => [item.id, item]));
  const primeiras = new Set();
  return OCASIOES.map(({ pecas, ...ocasiao }) => {
    const candidatas = [...new Set([...pecas, ...PECAS])].map(peca => {
      const { id, cor } = PRODUTO_DA_PECA[peca];
      const item = porId.get(id);
      if(!item || !item.p.config.categorias.includes(ocasiao.slug) || (cor && !temACor(item.p, cor))) return null;
      return { peca, cor: cor || null, id, tipo: item.p.config.categorias[0], p: item.p };
    }).filter(Boolean);
    const escolhidas = [];
    const incluir = (aceita) => {
      for(const c of candidatas){
        if(escolhidas.length >= IDEIAS_POR_OCASIAO) return;
        if(!escolhidas.some(e => e.id === c.id) && aceita(c)) escolhidas.push(c);
      }
    };
    incluir(c => !escolhidas.length && !primeiras.has(c.id));
    incluir(c => pecas.includes(c.peca));
    incluir(c => !escolhidas.some(e => e.tipo === c.tipo));
    incluir(() => true);
    if(escolhidas.length) primeiras.add(escolhidas[0].id);
    return { ...ocasiao, ideias: escolhidas.map(({ peca, cor, id, p }) => ({ peca, cor, produto: resumo(id, p) })) };
  }).filter(ocasiao => ocasiao.ideias.length);
}

function idsDaOcasiao(slug){
  const ocasiao = OCASIOES.find(o => o.slug === slug);
  return ocasiao ? ocasiao.pecas.map(peca => PRODUTO_DA_PECA[peca].id) : [];
}

module.exports = { PECAS, ocasioesDePresente, idsDaOcasiao };
