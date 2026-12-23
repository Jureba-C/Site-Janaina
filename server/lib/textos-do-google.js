const PARA_QUEM = {
  "casamento": "para casamento",
  "padrinhos": "para padrinhos",
  "dia-das-maes": "para o Dia das Mães",
  "dia-dos-pais": "para o Dia dos Pais",
  "professores": "para professores",
  "empresas": "para empresas",
  "aniversario": "de aniversário",
  "namorados": "para namorados",
  "brasilia": "de Brasília",
};

const ENVIO = "Enviamos de Brasília para todo o Brasil.";
const TEXTO_COMPLETO = 110;

function listar(itens){
  return itens.length > 1 ? `${itens.slice(0, -1).join(", ")} ou ${itens.at(-1)}` : itens[0] || "";
}

function oQueVaiNaPeca(personalizacao){
  if(!personalizacao?.ativa) return "";
  const { campos = {}, fotos } = personalizacao;
  return listar([campos.nome?.ativo && "nome", campos.frase?.ativo && "frase", fotos?.max > 0 && (fotos.max > 1 ? "fotos" : "foto")].filter(Boolean));
}

function descricaoDoProduto({ nome, medida, descricao, config }){
  const inicio = String(descricao || `${nome}${medida ? ` (${medida})` : ""}`).trim().replace(/([^.!?…])$/, "$1.");
  if(inicio.length > TEXTO_COMPLETO) return inicio;
  const arte = oQueVaiNaPeca(config?.personalizacao);
  return [inicio, arte && `Personalize com ${arte} e veja a prévia antes de comprar.`, ENVIO].filter(Boolean).join(" ");
}

function textosDaCategoria({ categoria, total, produtos }){
  const comArte = produtos.length > 0 && produtos.every(p => p.personalizavel);
  const algumaArte = produtos.some(p => p.personalizavel);
  const ocasiao = categoria.grupo === "ocasiao";
  const para = PARA_QUEM[categoria.slug] || `para ${categoria.nome}`;
  const titulo = ocasiao ? `Presentes ${comArte ? "personalizados " : ""}${para}` : `${categoria.nome}${comArte ? " com nome, frase ou foto" : ""}`;
  const inicio = ocasiao ? `${total} ${total === 1 ? "presente" : "presentes"} ${para}.` : `${categoria.nome}: ${total} ${total === 1 ? "opção" : "opções"} na Arte Canecas.`;
  return {
    titulo: `${titulo} — Arte Canecas`,
    descricao: [inicio, algumaArte && "Personalize com nome, frase ou fotos e veja a prévia antes de comprar.", ENVIO].filter(Boolean).join(" "),
  };
}

module.exports = { descricaoDoProduto, textosDaCategoria };
