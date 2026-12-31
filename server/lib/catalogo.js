const db = require("./db.js");
const regras = require("../js/regras-produto.js");
const { buildPackage } = require("./empacotamento.js");

const CORES_ALCA = [
  { nome: "Azul claro", hex: "#6EC6EA" },
  { nome: "Azul", hex: "#1E78C8" },
  { nome: "Azul-marinho", hex: "#1F2E6B" },
  { nome: "Rosa", hex: "#F2A7BE" },
  { nome: "Vermelho", hex: "#D7262E" },
  { nome: "Laranja", hex: "#F07A22" },
  { nome: "Vinho", hex: "#6E1F2E" },
  { nome: "Preto", hex: "#1E1E1E" },
  { nome: "Amarelo", hex: "#F6CF2E" },
  { nome: "Verde", hex: "#1E7A3E" },
  { nome: "Verde-limão", hex: "#9ACD32" },
];

const CUIDADOS_PORCELANA = "Pode ir ao micro-ondas e à lava-louças com sabão neutro. Evite esponja abrasiva na arte. A cor pode variar um pouco da tela.";
const CUIDADOS_METALIZADA = "Lave à mão, com esponja macia. Não vai ao micro-ondas nem à lava-louças, por causa do acabamento metalizado.";
const CUIDADOS_A_CONFIRMAR = "Lave à mão, com esponja macia. Micro-ondas: confirme com a Janaina antes de usar.";
const CUIDADOS_MAGICA = "Lave à mão, sem esponja abrasiva. Não use no micro-ondas nem na lava-louças, para a arte continuar aparecendo com o calor.";
const CUIDADOS_VIDRO = "Lave à mão, com esponja macia. Não vai ao micro-ondas.";
const CUIDADOS_GARRAFA = "Lave à mão, com esponja macia e sabão neutro. Não vai ao micro-ondas, ao freezer nem à lava-louças.";

const PERSONALIZACAO_PECA = {
  ativa: true,
  campos: {
    nome: { ativo: true, obrigatorio: false, limite: 20, rotulo: "Nome na frente" },
    frase: { ativo: true, obrigatorio: false, limite: 60, rotulo: "Frase no verso" },
    data: { ativo: true, obrigatorio: false, limite: 20, rotulo: "Data" },
    observacoes: { ativo: true, obrigatorio: false, limite: 240, rotulo: "Observações para a Janaina" },
  },
  letras: regras.LETRAS.map(l => l.id),
  artes: ["nome", "flor", "brasilia", "fotos", "foto"],
  fotos: { min: 0, max: 8, formato: "circulo" },
  verso: true,
};

const PERSONALIZACAO_PLANA = {
  ...PERSONALIZACAO_PECA,
  campos: {
    nome: { ativo: true, obrigatorio: false, limite: 30, rotulo: "Nome" },
    frase: { ativo: true, obrigatorio: false, limite: 80, rotulo: "Frase" },
    data: { ativo: true, obrigatorio: false, limite: 20, rotulo: "Data" },
    observacoes: { ativo: true, obrigatorio: false, limite: 240, rotulo: "Observações para a Janaina" },
  },
  fotos: { min: 0, max: 8, formato: "quadrado" },
  verso: false,
};

const PERSONALIZACAO_SO_NOME = {
  ativa: true,
  campos: {
    nome: { ativo: true, obrigatorio: false, limite: 30, rotulo: "Nome ou frase" },
    observacoes: { ativo: true, obrigatorio: false, limite: 240, rotulo: "Observações para a Janaina" },
  },
  letras: regras.LETRAS.map(l => l.id),
  artes: [],
  fotos: { min: 0, max: 1, formato: "circulo" },
  verso: false,
};

const SEM_PERSONALIZACAO = { ativa: false };

function opcoes(lista){
  return lista.map(o => (typeof o === "string" ? { nome: o } : o));
}

function cores(lista){
  return opcoes(lista).map(o => {
    const conhecida = CORES_ALCA.find(c => c.nome.toLowerCase() === String(o.nome).toLowerCase());
    return { ...o, hex: o.hex || (conhecida ? conhecida.hex : undefined) };
  });
}

function grupoCor(nome, lista, previa){
  return { id: "cor", nome, previa: previa || "alca", opcoes: cores(lista) };
}

function grupoModelo(nome, lista, previa){
  return { id: "modelo", nome: nome || "Modelo", previa: previa || null, opcoes: opcoes(lista) };
}

const CAIXA_CANECA = { largura: 12, altura: 12, comprimento: 12 };
const CAIXA_XICARA = { largura: 12, altura: 10, comprimento: 12 };
const CAIXA_GARRAFA = { largura: 10, altura: 28, comprimento: 10 };
const CAIXA_COPO = { largura: 12, altura: 16, comprimento: 12 };
const CAIXA_PEQUENA = { largura: 15, altura: 6, comprimento: 15 };

const TAMPA_BAMBU = { id: "tampa-bambu", nome: "Tampa de bambu", preco: 18, esgotado: true };

function caneca(nome, ml, preco, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["canecas", "aniversario", "dia-das-maes", "dia-dos-pais", "namorados", "professores", "empresas"],
      medida: ml ? `${ml} ml` : "",
      molde: "caneca",
      cuidados: CUIDADOS_PORCELANA,
      adicionais: [TAMPA_BAMBU],
      personalizacao: PERSONALIZACAO_PECA,
      peso: 0.45, caixa: CAIXA_CANECA,
      ...extra,
    },
  };
}

function vidro(nome, ml, preco, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["vidros-e-copos", "aniversario", "dia-dos-pais", "empresas", "namorados"],
      medida: ml ? `${ml} ml` : "",
      molde: "copo",
      cuidados: CUIDADOS_VIDRO,
      personalizacao: { ...PERSONALIZACAO_PECA, artes: ["nome", "flor", "brasilia"], fotos: { min: 0, max: 0 } },
      peso: 0.45, caixa: CAIXA_COPO,
      ...extra,
    },
  };
}

function xicara(nome, medida, preco, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["xicaras-e-kits", "casamento", "padrinhos", "dia-das-maes", "aniversario"],
      medida,
      molde: "xicara",
      cuidados: CUIDADOS_PORCELANA,
      personalizacao: PERSONALIZACAO_PECA,
      peso: 0.3, caixa: CAIXA_XICARA,
      ...extra,
    },
  };
}

function garrafa(nome, ml, preco, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["garrafas-e-termicos", "professores", "empresas", "dia-dos-pais", "aniversario"],
      medida: ml ? `${ml} ml` : "",
      molde: "garrafa",
      corPeca: "#C9CDD2",
      cuidados: CUIDADOS_GARRAFA,
      personalizacao: PERSONALIZACAO_PECA,
      peso: 0.4, caixa: CAIXA_GARRAFA,
      ...extra,
    },
  };
}

function lembranca(nome, preco, molde, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["lembrancas", "aniversario", "dia-das-maes", "namorados"],
      molde,
      personalizacao: PERSONALIZACAO_PLANA,
      peso: 0.25, caixa: CAIXA_PEQUENA,
      ...extra,
    },
  };
}

function acessorio(nome, preco, molde, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["acessorios-e-embalagens"],
      molde,
      personalizacao: SEM_PERSONALIZACAO,
      peso: 0.15, caixa: CAIXA_PEQUENA,
      ...extra,
    },
  };
}

function botton(nome, medida, preco, precoAtacado, extra = {}){
  return {
    name: nome, price: preco,
    config: {
      categorias: ["botons", "lembrancas", "empresas", "aniversario", "professores"],
      medida,
      molde: "botton",
      faixas: [{ min: 11, preco: precoAtacado }],
      qtdMinima: 3,
      personalizacao: { ...PERSONALIZACAO_PLANA, fotos: { min: 0, max: 1, formato: "circulo" }, campos: { nome: { ativo: true, limite: 30, rotulo: "Nome ou frase" }, observacoes: { ativo: true, limite: 240, rotulo: "Observações para a Janaina" } } },
      peso: 0.02, caixa: { largura: 10, altura: 3, comprimento: 10 },
      ...extra,
    },
  };
}

const NAO_EXISTE_COM_COLHER = Object.entries({ conica: ["azul", "verde-claro", "vermelho", "rosa"], reta: ["vermelho-escuro", "azul-escuro", "preto"] })
  .flatMap(([modelo, lista]) => lista.map(cor => ({ variacoes: { modelo, cor }, adicionais: [], situacao: "nao-existe" })));

const LISTA = [
  caneca("Caneca porcelana branca", 325, 40, { codigo: "CAN-BRA-325", fotos: ["/img/provisorias/caneca-rostinhos.jpg", "/img/provisorias/caneca-caixa-presente.jpg"], badges: ["Mais pedida"], estampas: { ativa: true, ids: [], obrigatoria: false } }),
  caneca("Caneca alça e dentro colorida", 325, 45, { codigo: "CAN-COR-325", fotos: ["/img/provisorias/canecas-alca-colorida.jpg"], badges: ["11 cores"], variacoes: [grupoCor("Cor da alça e do interior", CORES_ALCA.map(c => c.nome))] }),
  caneca("Caneca 100% preta", 325, 50, { codigo: "CAN-PRE-325", corPeca: "#232120", corAlca: "#232120" }),
  caneca("Caneca mini branca", 180, 42, { codigo: "CAN-MIN-180", formato: "mini" }),
  caneca("Caneca Imperial", 325, 50, { codigo: "CAN-IMP-325", formato: "imperial", variacoes: [grupoCor("Cor da alça e do interior", ["Verde", "Vermelho", "Azul", "Amarelo"])] }),
  caneca("Caneca alça e borda dourada", 325, 60, { codigo: "CAN-DOU-325", cuidados: CUIDADOS_METALIZADA, corAlca: "#C9A24B" }),
  caneca("Caneca alça e borda dourada grande", 440, 90, { codigo: "CAN-DOU-440", cuidados: CUIDADOS_METALIZADA, corAlca: "#C9A24B" }),
  caneca("Caneca Perla base quadrada roxa", 240, 50, { codigo: "CAN-PRQ-240", formato: "perla-quadrada", corPeca: "#A794C6", corAlca: "#A794C6", aviso: "ultimas" }),
  caneca("Caneca borda dourada colorida", 280, 60, { codigo: "CAN-BDC-280", cuidados: CUIDADOS_METALIZADA, formato: "esmaltada", variacoes: [grupoCor("Cor", [{ nome: "Verde", hex: "#A9CB66" }, { nome: "Amarela", hex: "#EFD27A" }, { nome: "Rosé", hex: "#C07C6B" }], "peca")] }),
  caneca("Caneca colorida com colher", 320, 55, { codigo: "CAN-COL-320", formato: "colher", variacoes: [grupoModelo("Base", ["Cônica", "Reta"]), grupoCor("Cor da alça, do interior e da colher", [{ nome: "Laranja", hex: "#EE7623" }, { nome: "Amarelo", hex: "#EFCB45" }, { nome: "Vermelho-escuro", hex: "#A31F3A" }, { nome: "Azul-escuro", hex: "#1F4A8C" }, { nome: "Preto", hex: "#1E1E1E" }, { nome: "Azul", hex: "#1F8DB8" }, { nome: "Verde claro", hex: "#7FC07F" }, { nome: "Vermelho", hex: "#D3202F" }, { nome: "Rosa", hex: "#DE8DB4" }])], combinacoes: NAO_EXISTE_COM_COLHER }),
  caneca("Caneca Candy Color areia fosco", 325, 55, { codigo: "CAN-CAN-325", variacoes: [grupoCor("Cor", [{ nome: "Azul", hex: "#A9CFE6" }, { nome: "Rosa", hex: "#F3C1CB" }, { nome: "Verde-água", hex: "#A8DCCB" }], "peca")] }),
  caneca("Caneca com tampa e base de silicone", 365, 60, { codigo: "CAN-SIL-365", formato: "silicone", adicionais: [], variacoes: [grupoCor("Cor da tampa e da base", [{ nome: "Turquesa", hex: "#4597AE" }, { nome: "Azul", hex: "#33239A" }, { nome: "Cinza", hex: "#6F757D" }, { nome: "Preto", hex: "#1E1E1E" }]), grupoModelo("Alça", ["Tradicional", { nome: "Coração", esgotado: true }])] }),
  caneca("Caneca alça coração", 325, 55, { codigo: "CAN-COR-ALC", formato: "coracao", variacoes: [grupoCor("Cor da alça e do interior", [{ nome: "Vermelho", hex: "#C4242C" }, { nome: "Branca", hex: "#FFFFFF" }, { nome: "Azul", hex: "#2A9FD6" }, { nome: "Lilás", hex: "#B79CD9" }, { nome: "Amarelo", hex: "#F6CF2E" }, { nome: "Preto", hex: "#1E1E1E" }])] }),
  caneca("Caneca de polímero", null, 30, { codigo: "CAN-POL", cuidados: CUIDADOS_A_CONFIRMAR, medida: "plástico resistente", categorias: ["canecas", "aniversario", "professores", "empresas"], variacoes: [grupoCor("Cor da alça e do interior", [{ nome: "Branca", hex: "#FFFFFF" }, ...[{ nome: "Vermelho", hex: "#D7262E" }, { nome: "Amarelo", hex: "#F6CF2E" }, { nome: "Verde", hex: "#1E7A3E" }, { nome: "Magenta", hex: "#A8328F" }, { nome: "Azul claro", hex: "#6EC6EA" }, { nome: "Azul", hex: "#1E78C8" }, { nome: "Preto", hex: "#1E1E1E" }].map(c => ({ ...c, preco: 5 }))])] }),
  caneca("Caneca mágica tradicional fosca", 325, 55, { codigo: "CAN-MAG-325", magica: true, corPeca: "#2A2827", corAlca: "#2A2827", cuidados: CUIDADOS_MAGICA, badges: ["Mágica"] }),
  caneca("Caneca mágica colorida com colher", 325, 65, { codigo: "CAN-MAC-325", formato: "colher", magica: true, corPeca: "#2A2827", corAlca: "#2A2827", cuidados: CUIDADOS_MAGICA, variacoes: [grupoCor("Cor do interior e da colher", [{ nome: "Laranja", hex: "#F58A1F" }, { nome: "Verde", hex: "#5BB52A" }, { nome: "Azul", hex: "#1D49B0" }, { nome: "Vermelho", hex: "#D0141E" }, { nome: "Rosa", hex: "#EC86AC" }, { nome: "Amarelo", hex: "#F8C81E" }])] }),
  caneca("Caneca Glow com glitter", 325, 55, { codigo: "CAN-GLO-325", cuidados: CUIDADOS_A_CONFIRMAR, formato: "glow", corPeca: "#C4C8CC", aviso: "ultimas", variacoes: [grupoCor("Cor", [{ nome: "Prata", hex: "#C4C8CC" }, { nome: "Dourada", hex: "#B98A45" }, { nome: "Azul", hex: "#3E93C6" }], "peca")] }),
  caneca("Caneca branca com faixa de glitter", 325, 55, { codigo: "CAN-FGL-325", cuidados: CUIDADOS_A_CONFIRMAR, formato: "faixa", aviso: "ultimas", variacoes: [grupoCor("Cor da faixa", [{ nome: "Dourada", hex: "#C2A03C" }, { nome: "Roxa", hex: "#9A5BB5" }, { nome: "Turquesa", hex: "#2DB3B5" }])] }),
  caneca("Caneca perolada", 325, 50, { codigo: "CAN-PRL-325", formato: "perolada", corPeca: "#B9BCC0", aviso: "ultimas", variacoes: [grupoCor("Cor", [{ nome: "Prata", hex: "#B9BCC0" }, { nome: "Dourada", hex: "#E2B450" }, { nome: "Rosa", hex: "#E9A3BB", esgotado: true }], "peca")] }),
  caneca("Caneca neon", 325, 50, { codigo: "CAN-NEO-325", formato: "neon", corPeca: "#D3F53C", aviso: "ultimas" }),
  caneca("Caneca espelhada", 325, 55, { codigo: "CAN-ESP-325", cuidados: CUIDADOS_METALIZADA, formato: "espelhada", corPeca: "#D9B65A", aviso: "ultimas" }),
  { ...caneca("Caneca tigela", 480, 60, { codigo: "CAN-TIG-480", formato: "tigela" }), soldOut: true },

  vidro("Caneca de vidro", 325, 47, { codigo: "VID-CAN-325", formato: "vidro", molde: "caneca", corPeca: "#EEF1F2", variacoes: [grupoModelo("Modelo", ["Transparente", "Transparente com alça coração", "Jateada"])] }),
  vidro("Mason Jar", 400, 55, { codigo: "VID-MAS-400", formato: "mason" }),
  vidro("Copo jateado com tampa de bambu e canudo", 400, 60, { codigo: "VID-JAT-400", formato: "jateado" }),
  vidro("Copo de vidro com tampa de bambu e canudo", 400, 70, { codigo: "VID-TRA-400" }),
  vidro("Caneca de chopp", 445, 60, { codigo: "VID-CHO-445", formato: "chopp", badges: ["Dia dos Pais"] }),
  vidro("Copo de cerveja", 370, 55, { codigo: "VID-CER-370", formato: "cerveja", variacoes: [grupoModelo("Modelo", ["Jateado", { nome: "Transparente", esgotado: true }])] }),
  vidro("Copo de whisky", 250, 40, { codigo: "VID-WHI-250", formato: "whisky" }),

  xicara("Xícara Ipês Brasília", "150 ml", 42, { codigo: "XIC-IPE-150", formato: "ipe", categorias: ["xicaras-e-kits", "ipes-brasilia", "brasilia", "casamento", "padrinhos"], fotos: ["/img/provisorias/xicara-ipes.jpg", "/img/provisorias/xicara-catedral.jpg"], badges: ["Coleção Brasília"] }),
  xicara("Torre de xícaras Ipês", "150 ml cada", 95, { codigo: "XIC-TOR", formato: "torre", categorias: ["xicaras-e-kits", "ipes-brasilia", "brasilia", "padrinhos", "casamento"], badges: ["Preferida dos padrinhos"], variacoes: [grupoModelo("Quantidade", ["Com 2 xícaras", { nome: "Com 4 xícaras", preco: 65 }])], peso: 0.8, caixa: { largura: 14, altura: 30, comprimento: 14 } }),
  xicara("Xícara off white empilhável", "200 ml", 35, { codigo: "XIC-OFF-200", corPeca: "#F3EEE4", fotos: ["/img/provisorias/xicaras-casamento.jpg"] }),
  xicara("Kit xícara com pires", "75 a 180 ml", 55, { codigo: "XIC-KIT", formato: "kit", variacoes: [grupoModelo("Kit", ["Mini 75 ml", "Expresso 88 ml", "Duplo 180 ml", { nome: "Completo 177 ml com colher", preco: 5 }])] }),
  xicara("Xícara mágica com pires", "90 ml", 55, { codigo: "XIC-MAG-90", formato: "magica", magica: true, corPeca: "#2A2827", cuidados: CUIDADOS_MAGICA }),
  xicara("Xícara Petit fosca com pires", "90 ml", 60, { codigo: "XIC-PET-90", formato: "petit", variacoes: [grupoCor("Cor", [{ nome: "Marrom", hex: "#8A6A55" }, { nome: "Verde claro", hex: "#B9D3B4" }, { nome: "Rosa claro", hex: "#F0CFCF" }])] }),

  garrafa("Garrafa de alumínio 2 bicos", 600, 50, { codigo: "GAR-AL2-600", formato: "bicos" }),
  garrafa("Garrafa de alumínio básica", 500, 55, { codigo: "GAR-ALB-500", formato: "basica", fotos: ["/img/provisorias/garrafa-professores.jpg"], badges: ["Volta às aulas"] }),
  garrafa("Garrafa de alumínio esportiva", 600, 60, { codigo: "GAR-ALE-600", formato: "esportiva" }),
  garrafa("Garrafa de alumínio com mosquetão", 500, 40, { codigo: "GAR-ALM-500", formato: "mosquetao", corPeca: "#F4F4F2" }),
  garrafa("Garrafa inox prata", 500, 60, { codigo: "GAR-INX-500", fotos: ["/img/provisorias/garrafa-inox-brasilia.jpg"] }),
  garrafa("Garrafa inox prata compacta", 400, 68, { codigo: "GAR-INX-400", formato: "compacta", aviso: "ultimas" }),
  garrafa("Garrafa térmica", 500, 120, { codigo: "GAR-TER-500", formato: "termica", variacoes: [grupoCor("Cor", [{ nome: "Prata", hex: "#C9CDD2" }, { nome: "Branca", hex: "#F4F4F2" }], "peca")] }),
  garrafa("Garrafa térmica com glitter", 500, 130, { codigo: "GAR-GLI-500", formato: "glitter", variacoes: [grupoCor("Cor", [{ nome: "Dourada", hex: "#D8B868" }, { nome: "Rosa", hex: "#EDB3C3" }, { nome: "Prata", hex: "#C9CDD2" }], "peca")] }),
  garrafa("Garrafa infantil de alumínio com bico automático", 500, 60, { codigo: "GAR-INF-500", formato: "infantil", corPeca: "#F4F4F2", categorias: ["garrafas-e-termicos", "professores", "aniversario"] }),
  garrafa("Garrafa térmica com tampa de bambu", 600, 140, { codigo: "GAR-BAM-600", formato: "bambu", corPeca: "#F4F4F2" }),
  { ...garrafa("Garrafa térmica com porta-celular", 600, 95, { codigo: "GAR-CEL-600", formato: "celular", corPeca: "#F4F4F2" }), soldOut: true },
  { ...garrafa("Garrafa térmica rosa fosco", 500, 120, { codigo: "GAR-ROS-500", corPeca: "#E7B9C1" }), soldOut: true },
  garrafa("Garrafa térmica com tampa emborrachada", 900, 139, { codigo: "GAR-900", formato: "grande", corPeca: "#F0CFCF", variacoes: [grupoCor("Cor", [{ nome: "Rosa claro", hex: "#F0CFCF" }, { nome: "Branca", hex: "#F4F4F2", esgotado: true }], "peca")], peso: 0.55 }),
  garrafa("Garrafa de vidro com difusor para chá", 300, 110, { codigo: "GAR-CHA-300", formato: "difusor", corPeca: "#EEF1F2", medida: "300 ml · parede dupla", variacoes: [grupoCor("Cor", [{ nome: "Azul", hex: "#7FA9D6" }, { nome: "Dourado", hex: "#D8B868" }, { nome: "Verde", hex: "#8FBF9A" }])] }),
  garrafa("Copo térmico com encaixe para carro", 750, 110, { codigo: "GAR-CAR-750", formato: "copo-termico" }),
  garrafa("Caneca inox com tampa", 250, 60, { codigo: "GAR-CIN-250", formato: "inox", molde: "caneca", corPeca: "#C9CDD2", caixa: CAIXA_CANECA, peso: 0.35 }),

  {
    name: "Ipê Brasília artesanal", price: 40,
    fotos: ["/img/provisorias/ipe-amarelo.jpg", "/img/provisorias/ipe-roxo.jpg"],
    badges: ["Feito à mão"],
    config: {
      categorias: ["ipes-brasilia", "brasilia", "lembrancas", "casamento", "empresas"],
      medida: "fio náutico e base de madeira", codigo: "IPE",
      molde: "flor",
      formato: "ipe",
      corPeca: "#F2C230",
      cuidados: "Peça feita à mão, em fio náutico e base de madeira. Mantenha longe da umidade.",
      variacoes: [grupoModelo("Tamanho", ["P · 15 cm", { nome: "M · 30 cm", preco: 50 }, { nome: "G · 37 cm", preco: 110 }], "tamanho"), grupoCor("Cor", [{ nome: "Amarelo", hex: "#F2C230" }, { nome: "Roxo", hex: "#6A48D0" }, { nome: "Rosa", hex: "#E8488C" }], "peca")],
      personalizacao: SEM_PERSONALIZACAO,
      peso: 0.3, caixa: { largura: 20, altura: 40, comprimento: 20 },
    },
  },

  lembranca("Azulejo personalizado com suporte", 30, "azulejo", { codigo: "AZU", medida: "10×10, 15×15 ou 20×20 cm", variacoes: [grupoModelo("Tamanho", ["10×10 cm", { nome: "15×15 cm", preco: 8 }, { nome: "20×20 cm", preco: 12 }], "tamanho")], cuidados: "Limpe com pano úmido. O suporte acompanha.", peso: 0.4, caixa: { largura: 22, altura: 6, comprimento: 22 } }),
  lembranca("Base de madeira com mini buquê", 30, "plano", { codigo: "AZU-BAS", formato: "suporte-buque", categorias: ["lembrancas", "acessorios-e-embalagens"], medida: "para azulejo 15×15", personalizacao: SEM_PERSONALIZACAO }),
  lembranca("Chaveiro de acrílico", 10, "botton", { codigo: "CHA-ACR", formato: "quadrado", variacoes: [grupoModelo("Modelo", ["Quadrado", { nome: "Com tessel", preco: 5 }])], peso: 0.03 }),
  lembranca("Potinho do amor", 30, "caixa", { codigo: "POT-AMO", formato: "pote", medida: "5×7 cm · com 3 fotos", categorias: ["lembrancas", "namorados", "dia-das-maes"], personalizacao: { ...PERSONALIZACAO_PLANA, artes: [], fotos: { min: 3, max: 3, formato: "quadrado" } } }),
  lembranca("Espelho de bolsa", 29, "plano", { codigo: "ESP-BOL", formato: "espelho", medida: "7×7 cm", peso: 0.05 }),
  lembranca("Quebra-cabeça personalizado", 20, "plano", { codigo: "QUE", formato: "quebra", variacoes: [grupoModelo("Peças", ["24 peças", { nome: "48 peças", preco: 10 }, { nome: "60 peças", preco: 20 }])] }),
  lembranca("Mousepad personalizado", 25, "plano", { codigo: "MOU", formato: "mousepad", categorias: ["lembrancas", "empresas", "professores", "dia-dos-pais"], variacoes: [grupoModelo("Modelo", [{ id: "retangular", nome: "Retangular · 21×17 cm" }, { id: "ergonomico", nome: "Ergonômico com apoio · 20×25 cm", preco: 10 }, { id: "com-apoio", nome: "Retangular com apoio · 21,5×23,5 cm", preco: 12 }])] }),
  lembranca("Toalhinha de lavabo", 18, "plano", { codigo: "TOA", formato: "toalhinha", medida: "com nome e arte" }),
  lembranca("Máscara de neoprene", 25, "plano", { codigo: "MAS", formato: "mascara", medida: "máscara de dormir", qtdMinima: 2 }),
  lembranca("Mini polaroid de mesa", 40, "plano", { codigo: "POL", formato: "polaroid", medida: "8×10 cm", cuidados: "Limpe com pano seco e macio. Mantenha longe da umidade.", personalizacao: { ...PERSONALIZACAO_PLANA, campos: { observacoes: { ativo: true, obrigatorio: false, limite: 240, rotulo: "Música do Spotify (nome e artista, ou o link)" } }, artes: ["foto"], fotos: { min: 1, max: 1, formato: "quadrado" } } }),

  botton("Botton broche pequeno", "3,2 cm", 4, 3.5, { codigo: "BOT-P" }),
  botton("Botton broche médio", "4,4 cm", 5, 4.5, { codigo: "BOT-M" }),
  botton("Botton broche grande", "5,5 cm", 6.5, 5.5, { codigo: "BOT-G" }),
  botton("Ímã de botton", "5,5 cm", 5.5, 4.5, { codigo: "BOT-IMA" }),
  botton("Chaveiro abridor de garrafa", "4,4 cm", 12, 10, { codigo: "BOT-ABR", formato: "abridor", categorias: ["botons", "lembrancas", "empresas", "dia-dos-pais"] }),

  { ...acessorio("Tampa de bambu para caneca", 18, "plano", { codigo: "ACE-TAM", formato: "tampa" }), soldOut: true },
  { ...acessorio("Pires de madeira", 17, "plano", { codigo: "ACE-PIR", formato: "pires" }), soldOut: true },
  acessorio("Mini coador", 25, "plano", { codigo: "ACE-COA", formato: "coador", variacoes: [grupoModelo("Modelo", ["Base de madeira", "Todo de metal"])] }),
  acessorio("Difusor de chá com saquinho de algodão", 15, "plano", { codigo: "ACE-DIF", formato: "infusor" }),
  acessorio("Mini buquê de flores secas", 8, "flor", { codigo: "ACE-BUQ", categorias: ["acessorios-e-embalagens", "namorados", "dia-das-maes"] }),
  acessorio("Base para azulejo", 17, "plano", { codigo: "ACE-BAZ", formato: "suporte" }),
  acessorio("Tessel para chaveiro", 5, "plano", { codigo: "ACE-TES", formato: "borlas", peso: 0.01 }),
  acessorio("Caixa de MDF com tampa personalizada", 35, "caixa", { codigo: "ACE-MDF", formato: "aberta", personalizacao: PERSONALIZACAO_SO_NOME, variacoes: [grupoModelo("Tamanho", ["15×15 cm", { nome: "20×20 cm", preco: 5 }])], peso: 0.35, caixa: { largura: 22, altura: 12, comprimento: 22 } }),
  acessorio("Caixa de presente", 10, "caixa", { codigo: "ACE-CXP", formato: "caixinha", personalizacao: PERSONALIZACAO_SO_NOME, fotos: ["/img/provisorias/caneca-caixa-presente.jpg"], variacoes: [grupoModelo("Tamanho", ["13×13 cm", { nome: "17×17 cm", preco: 2 }, { nome: "25×25 cm", preco: 7 }])], peso: 0.12, caixa: { largura: 26, altura: 8, comprimento: 26 } }),
  acessorio("Cesta de presente", 35, "plano", { codigo: "ACE-CES", formato: "cesta", medida: "12×24×16 cm", tamanho: { largura: 240, altura: 120 }, personalizacao: PERSONALIZACAO_SO_NOME, peso: 0.3, caixa: { largura: 24, altura: 16, comprimento: 12 } }),
];

const capa = (estampa, nome, letra = "moderna") => ({ estampa, nome, letra });

const CAPAS = {
  "Caneca porcelana branca": capa("mosaico", "Helena"),
  "Caneca alça e dentro colorida": capa("listras-terracota", "Rafael"),
  "Caneca 100% preta": capa(null, "Marcos", "classica"),
  "Caneca mini branca": capa("coracoes", "Bia", "classica"),
  "Caneca Imperial": capa("listras-verdes", "Vovô"),
  "Caneca alça e borda dourada": capa("sol", "Júlia", "classica"),
  "Caneca alça e borda dourada grande": capa("faixa-verde", "Lúcia", "classica"),
  "Caneca Perla base quadrada roxa": capa(null, "Mãe", "classica"),
  "Caneca borda dourada colorida": capa(null, "Theo", "classica"),
  "Caneca colorida com colher": capa("ondas-terracota", "Lia", "classica"),
  "Caneca Candy Color areia fosco": capa(null, "Duda", "classica"),
  "Caneca com tampa e base de silicone": capa("listras-turquesa", "Igor"),
  "Caneca alça coração": capa("coracoes", "Amor", "classica"),
  "Caneca de polímero": capa("corrida", "Pedro"),
  "Caneca mágica tradicional fosca": capa("ladrilho", "Marina"),
  "Caneca mágica colorida com colher": capa("sol", "Nina", "classica"),
  "Caneca Glow com glitter": capa(null, "Nina", "classica"),
  "Caneca branca com faixa de glitter": capa(null, "Rita", "classica"),
  "Caneca perolada": capa(null, "Malu", "classica"),
  "Caneca neon": capa(null, "Téo", "classica"),
  "Caneca espelhada": capa(null, "Gabi", "classica"),
  "Caneca tigela": capa("listras-verdes", "Marcos"),
  "Caneca de vidro": capa(null, "Leo", "classica"),
  "Mason Jar": capa(null, "Clara", "classica"),
  "Copo jateado com tampa de bambu e canudo": capa(null, "Bela", "classica"),
  "Copo de vidro com tampa de bambu e canudo": capa(null, "Sofia", "classica"),
  "Caneca de chopp": capa(null, "Pai", "classica"),
  "Copo de cerveja": capa(null, "Tião", "classica"),
  "Copo de whisky": capa(null, "Avô", "classica"),
  "Xícara Ipês Brasília": { ...capa(null, "Lúcia", "classica"), arte: "brasilia" },
  "Torre de xícaras Ipês": capa("mosaico", "Ana"),
  "Xícara off white empilhável": capa("listras-terracota", "Helena", "classica"),
  "Kit xícara com pires": capa("ladrilho", "Bela"),
  "Xícara mágica com pires": capa("ondas-vermelha", "Duda", "classica"),
  "Xícara Petit fosca com pires": capa(null, "Café", "classica"),
  "Garrafa de alumínio 2 bicos": capa("ondas-verde-garrafa", "Davi"),
  "Garrafa de alumínio básica": capa("ondas-terracota-garrafa", "Ana"),
  "Garrafa de alumínio esportiva": capa("corrida-garrafa", "Leo"),
  "Garrafa de alumínio com mosquetão": capa("ladrilho-garrafa", "Lara"),
  "Garrafa inox prata": capa(null, "Paula", "classica"),
  "Garrafa inox prata compacta": capa(null, "Rui", "classica"),
  "Garrafa térmica": capa(null, "Marina", "classica"),
  "Garrafa térmica com glitter": capa(null, "Luiza", "classica"),
  "Garrafa infantil de alumínio com bico automático": capa("sol-garrafa", "Nina"),
  "Garrafa térmica com tampa de bambu": capa("mosaico-garrafa", "Bruna"),
  "Garrafa térmica com porta-celular": capa("ondas-azul-garrafa", "Diego"),
  "Garrafa térmica rosa fosco": capa(null, "Laura", "classica"),
  "Garrafa térmica com tampa emborrachada": capa(null, "Isa", "classica"),
  "Garrafa de vidro com difusor para chá": capa(null, "Iara", "classica"),
  "Copo térmico com encaixe para carro": capa("faixa-vermelha-garrafa", "Diego"),
  "Caneca inox com tampa": capa(null, "Bruno", "classica"),
  "Azulejo personalizado com suporte": capa("ladrilho-plana", "Casa da Vó"),
  "Chaveiro de acrílico": capa("ondas-verde-plana", "Lu"),
  "Potinho do amor": capa("coracoes-plana", "Amor", "classica"),
  "Espelho de bolsa": capa("coracoes-plana", "Mel", "classica"),
  "Quebra-cabeça personalizado": capa("ladrilho-plana", "Família"),
  "Mousepad personalizado": capa("mosaico-plana", "Rafael"),
  "Toalhinha de lavabo": capa("ondas-azul-plana", "Ana", "classica"),
  "Máscara de neoprene": capa("listras-turquesa-plana", "Theo"),
  "Botton broche pequeno": capa("ondas-terracota-plana", "Bia"),
  "Botton broche médio": capa("sol-plana", "Duda", "classica"),
  "Botton broche grande": capa("coracoes-plana", "Mila", "classica"),
  "Ímã de botton": capa("ondas-verde-plana", "Gael"),
  "Chaveiro abridor de garrafa": capa("ondas-marinho-plana", "Pai"),
  "Caixa de MDF com tampa personalizada": capa("mosaico-plana", "Lia"),
  "Caixa de presente": capa("ondas-verde-plana", "Júlia", "classica"),
  "Cesta de presente": capa("listras-terracota-plana", "Vovó", "classica"),
};

const DESCRICOES = {
  "Caneca com tampa e base de silicone": "Caneca branca de 365 ml, com tampa e base de silicone.",
  "Caneca de polímero": "Caneca de plástico resistente, branca ou colorida.",
  "Caneca mágica tradicional fosca": "Caneca de 325 ml com acabamento fosco. A arte aparece com o calor da bebida.",
  "Caneca tigela": "Ideal para comer sopas, sereais, saladas e aquela sua sobremesa favorita. Tem 480 ml.",
  "Xícara Ipês Brasília": "Xícara de 150 ml da coleção Ipês Brasília.",
  "Torre de xícaras Ipês": "A preferida dos padrinhos, um presente inesquecível. As xícaras de 150 ml vão empilhadas no suporte de metal.",
  "Xícara off white empilhável": "Xícara off white de 200 ml, ideal para empilhar.",
  "Xícara Petit fosca com pires": "Modelo elegante, em cores suaves. Xícara de 90 ml, com pires.",
  "Garrafa infantil de alumínio com bico automático": "Ideal para escolas, atividades ao ar livre, esportes e brindes personalizados. Garrafa de alumínio de 500 ml, com bico automático.",
  "Garrafa térmica com tampa emborrachada": "Com tampa emborrachada, conserva a bebida em até 48h. Tem 900 ml.",
  "Garrafa de vidro com difusor para chá": "Garrafa de 300 ml em vidro com parede dupla e difusor para chá.",
  "Copo térmico com encaixe para carro": "Copo térmico de 750 ml, com tampa e encaixe para carro.",
  "Base de madeira com mini buquê": "Base de madeira com um mini buquê de flores secas. Ideal para azulejo de 15×15 cm. O azulejo é vendido separado.",
  "Potinho do amor": "Potinho de vidro com tampa de rolha, 3 fotos, flores secas e sacola com laço. Tem 7 cm de altura e 5 cm de largura.",
  "Espelho de bolsa": "Espelho de 7×7 cm que abre e fecha, com a sua arte na tampa.",
  "Mousepad personalizado": "Mousepad com a sua arte, em três modelos: retangular, retangular com apoio e ergonômico com apoio.",
  "Máscara de neoprene": "Máscara de dormir em neoprene, com a sua arte na frente. Pedido mínimo de 2 unidades.",
  "Mini polaroid de mesa": "Sua foto e o código da música no Spotify, em papel fotográfico adesivo com película protetora transparente. A base é de madeira crua, com as bordas sem pintura.",
  "Difusor de chá com saquinho de algodão": "Difusor de metal para chá. Acompanha um saquinho de algodão cru.",
  "Mini buquê de flores secas": "Mini buquê de flores secas. Consulte as cores disponíveis com a Janaina.",
  "Base para azulejo": "Transforme o seu azulejo em uma peça decorativa. Serve para todos os tamanhos. O azulejo é vendido separado.",
  "Tessel para chaveiro": "Tessel para pendurar no chaveiro. Várias cores: confira as disponíveis com a Janaina.",
  "Caixa de MDF com tampa personalizada": "Personalizada na parte de dentro da tampa. Acompanha papel colmeia, papel de seda, laço de cetim, folhas secas naturais e um buquê de flores secas na parte de fora.",
  "Caixa de presente": "Caixa de papelão branco com papel colmeia, papel de seda, laço de cetim e a sua mensagem na parte de fora.",
  "Cesta de presente": "Cesta com a frente personalizada, papel colmeia, papel de seda, laço e folhas secas.",
  "Ipê Brasília artesanal": "A beleza dos ipês em uma peça que floresce o ano inteiro. Feito artesanalmente de fio náutico, arame metálico e base de madeira envernizada.",
};

const MOLDE_DA_CATEGORIA = {
  "canecas": "caneca",
  "xicaras-e-kits": "xicara",
  "vidros-e-copos": "copo",
  "garrafas-e-termicos": "garrafa",
  "ipes-brasilia": "flor",
  "lembrancas": "plano",
  "botons": "botton",
  "acessorios-e-embalagens": "caixa",
};

function configPadrao(categoria){
  const molde = MOLDE_DA_CATEGORIA[categoria] || "caneca";
  const modelo = {
    caneca: caneca("", 325, 0).config,
    xicara: xicara("", "", 0).config,
    copo: vidro("", 0, 0).config,
    garrafa: garrafa("", 0, 0).config,
    plano: lembranca("", 0, "plano").config,
    flor: { ...acessorio("", 0, "flor").config },
    caixa: acessorio("", 0, "caixa").config,
    botton: { ...botton("", "", 0, 0).config, faixas: [], qtdMinima: 1 },
  }[molde];
  const { fotos, badges, codigo, ...resto } = modelo;
  return regras.normalizarConfig({ ...resto, medida: "", adicionais: molde === "caneca" ? resto.adicionais : [], categorias: categoria ? [categoria] : [] });
}

function comCapa(nome, config){
  const daLista = CAPAS[nome];
  if(!daLista || "capa" in config) return config;
  const estampas = config.estampas || {};
  return { ...config, capa: daLista, estampas: daLista.estampa ? { ...estampas, ativa: true } : estampas };
}

const PRODUCTS = {};
LISTA.forEach((bruto, i) => {
  const { fotos, badges, ...restoConfig } = bruto.config;
  PRODUCTS[i + 1] = {
    name: bruto.name,
    price: bruto.price,
    photos: bruto.fotos || fotos || [],
    badges: bruto.badges || badges || [],
    soldOut: Boolean(bruto.soldOut),
    config: regras.normalizarConfig(comCapa(bruto.name, restoConfig)),
  };
});

const BUILTIN_CATEGORIES = [
  { slug: "canecas", label: "Canecas", grupo: "tipo" },
  { slug: "xicaras-e-kits", label: "Xícaras e kits", grupo: "tipo" },
  { slug: "vidros-e-copos", label: "Vidros e copos", grupo: "tipo" },
  { slug: "garrafas-e-termicos", label: "Garrafas e térmicos", grupo: "tipo" },
  { slug: "ipes-brasilia", label: "Ipês Brasília", grupo: "tipo" },
  { slug: "lembrancas", label: "Lembranças", grupo: "tipo" },
  { slug: "botons", label: "Bottons", grupo: "tipo" },
  { slug: "acessorios-e-embalagens", label: "Acessórios e embalagens", grupo: "tipo" },
  { slug: "casamento", label: "Casamento", grupo: "ocasiao" },
  { slug: "padrinhos", label: "Padrinhos", grupo: "ocasiao" },
  { slug: "dia-das-maes", label: "Dia das Mães", grupo: "ocasiao" },
  { slug: "dia-dos-pais", label: "Dia dos Pais", grupo: "ocasiao" },
  { slug: "professores", label: "Professores", grupo: "ocasiao" },
  { slug: "empresas", label: "Empresas", grupo: "ocasiao" },
  { slug: "aniversario", label: "Aniversário", grupo: "ocasiao" },
  { slug: "namorados", label: "Namorados", grupo: "ocasiao" },
  { slug: "brasilia", label: "Brasília", grupo: "ocasiao" },
];
const PRODUCT_CATEGORIES = BUILTIN_CATEGORIES.map(c => c.slug);
const PRODUCT_BADGES = ["Mais pedida", "Novidade", "Coleção Brasília", "Preferida dos padrinhos", "11 cores", "Mágica", "Feito à mão", "Volta às aulas", "Dia dos Pais", "Dia das Mães", "Com fotos"];

const CUSTOM_PRODUCT_ID_START = 1000;


function getAllCategories(){
  const lista = [
    ...BUILTIN_CATEGORIES.map(c => ({ ...c, builtin: true })),
    ...db.listCustomCategories().map(c => ({ slug: c.slug, label: c.label, grupo: c.grupo === "ocasiao" ? "ocasiao" : "tipo", builtin: false })),
  ];
  const vistos = new Set();
  return lista.filter(c => (vistos.has(c.slug) ? false : vistos.add(c.slug)));
}
function isValidCategorySlug(slug){
  return getAllCategories().some(c => c.slug === slug);
}


function getProductOverridesMap(){
  const map = new Map();
  for(const row of db.listProductOverrides()) map.set(row.product_id, row);
  return map;
}
function getAllProductIds(){
  const baseOrder = [...Object.keys(PRODUCTS).map(Number), ...db.listCustomProducts().map(p => p.id)];
  const sortOrderById = new Map();
  for(const row of db.listProductOverrides()){
    if(row.sort_order != null) sortOrderById.set(row.product_id, row.sort_order);
  }
  for(const p of db.listCustomProducts()){
    if(p.sort_order != null) sortOrderById.set(p.id, p.sort_order);
  }
  if(sortOrderById.size === 0) return baseOrder;
  return baseOrder
    .map((id, baseIndex) => ({ id, baseIndex, pos: sortOrderById.get(id) }))
    .sort((a, b) => {
      if(a.pos == null && b.pos == null) return a.baseIndex - b.baseIndex;
      if(a.pos == null) return 1;
      if(b.pos == null) return -1;
      return a.pos - b.pos || a.baseIndex - b.baseIndex;
    })
    .map(item => item.id);
}
function photosFromRow(row){
  return row.photos != null ? JSON.parse(row.photos) : (row.photo_url ? [row.photo_url] : []);
}
function configDaLinha(row){
  if(!row?.config_json) return null;
  try { return JSON.parse(row.config_json); } catch { return null; }
}
function comCategoriaPrincipal(produto){
  return { ...produto, category: produto.config.categorias[0] || null };
}
function effectiveProduct(id, overridesMap){
  if(id >= CUSTOM_PRODUCT_ID_START){
    const custom = db.getCustomProduct(id);
    if(!custom) return null;
    const photos = photosFromRow(custom);
    const salva = configDaLinha(custom);
    const config = regras.normalizarConfig(salva || {
      categorias: custom.category ? [custom.category] : [],
      peso: custom.weight,
      caixa: { largura: custom.width, altura: custom.height, comprimento: custom.length },
    });
    return comCategoriaPrincipal({
      name: custom.name, price: custom.price,
      photos, photoUrl: photos[0] || null,
      badges: custom.badges ? JSON.parse(custom.badges) : [],
      description: custom.description || null,
      hidden: Boolean(custom.hidden),
      soldOut: Boolean(custom.sold_out),
      config,
    });
  }
  const base = PRODUCTS[id];
  if(!base) return null;
  const override = overridesMap.get(id);
  if(!override){
    return comCategoriaPrincipal({ ...base, photoUrl: base.photos[0] || null, description: DESCRICOES[base.name] || null, hidden: false });
  }
  const photos = override.photos != null || override.photo_url ? photosFromRow(override) : base.photos;
  const salva = configDaLinha(override);
  if(salva && !salva.formato && salva.molde === base.config.molde && salva.molde !== "copo") salva.formato = base.config.formato;
  return comCategoriaPrincipal({
    ...base,
    name: override.name || base.name,
    price: override.price != null ? override.price : base.price,
    photos, photoUrl: photos[0] || null,
    badges: override.badges ? JSON.parse(override.badges) : base.badges,
    description: override.description || DESCRICOES[base.name] || null,
    hidden: Boolean(override.hidden),
    soldOut: override.sold_out != null ? Boolean(override.sold_out) : base.soldOut,
    config: salva ? regras.normalizarConfig(comCapa(base.name, salva)) : base.config,
  });
}

module.exports = {
  CORES_ALCA,
  DESCRICOES,
  MOLDE_DA_CATEGORIA,
  configPadrao,
  buildPackage,
  PRODUCTS,
  BUILTIN_CATEGORIES,
  PRODUCT_CATEGORIES,
  PRODUCT_BADGES,
  CUSTOM_PRODUCT_ID_START,
  getAllCategories,
  isValidCategorySlug,
  getProductOverridesMap,
  getAllProductIds,
  photosFromRow,
  effectiveProduct,
};
