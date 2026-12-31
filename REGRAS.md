# Regras do Caio — ler antes de QUALQUER mudança no código

Este arquivo guarda as instruções que o Caio passou. Ele é carregado junto com
o `CLAUDE.md` em toda sessão. Sempre que o Caio der uma instrução nova que
valha para as próximas vezes, **acrescente aqui** (seção "Instruções
acumuladas"), com a data.

## Antes de mexer

1. Ler este arquivo, o `CLAUDE.md` e o `PLANO.md` (a fase atual e as decisões
   já tomadas).
2. Confirmar em qual fase do plano a mudança entra. Se for decisão de gosto ou
   tiver custo, perguntar antes.

## Durante

3. **Nenhum comentário no código** — JS, HTML, CSS, SQL dentro do JS,
   `.env.example`, `.gitignore`. Explicação vai para os `.md`.
4. Seguir o estilo do código ao redor (nomes em português, sem framework,
   CommonJS no servidor).
5. Deixar o **servidor ao vivo** rodando para o Caio acompanhar:
   `cd server && npm run ao-vivo` (abre `http://localhost:3000` e recarrega
   sozinho a cada arquivo salvo). Na nuvem, mandar as capturas de tela ao
   Caio depois de cada mudança visível.

## Depois de TODA mudança (sem exceção)

6. `cd server && npm run verificar` — sem comentários + todos os testes.
7. `cd server && npm run conferir` — abre o site num navegador de verdade em
   celular 360 e 390, tablet 768, computador 1440 e 1920, com e sem
   animação, e aponta erro de JavaScript, requisição falhando, imagem
   quebrada, rolagem para o lado e carrinho que não funciona. As capturas
   ficam em `server/.conferencia/`.
8. **Olhar as capturas de verdade** antes de dizer que ficou bom.
9. Relatar com honestidade: o que mudou, o que foi testado, o que falhou.
   Só dizer "pronto" quando 6 e 7 passarem.
10. Bug encontrado é corrigido na hora (e ganha teste quando der), mesmo que
    tenha vindo do site da Adriana.

## Sempre

11. Respostas em português (Brasil), curtas, diretas, sem jargão. ⚠️ só no que
    depende do Caio ou da cliente.
12. Nunca pedir nem colar senhas/tokens no chat.
13. Nunca publicar (push na `main`, deploy, variável na hospedagem) sem o
    Caio dizer "pode subir/publicar".
14. Só fotos e artes reais da cliente. Nada de imagem gerada por IA no site.
15. O objetivo é um site **perfeito para mandar à cliente**: parecido com a
    inspiração (aquitemcaneca.com.br) na estrutura e na experiência, com a
    identidade visual da cliente (Instagram @arte.canecasbsb, bio.site/arte.canecas
    e os catálogos dela no Canva). Não copiar logo, artes nem textos da loja de
    inspiração.

## Instruções acumuladas

- 2026-10-26 — O site vende **canecas** (cliente: Janaina, @arte.canecasbsb).
  Inspiração: https://www.aquitemcaneca.com.br/. Identidade: Instagram
  https://www.instagram.com/arte.canecasbsb/, bio https://bio.site/arte.canecas,
  catálogos https://www.canva.com/design/DAGf4OdpSmU/1XzBNdRORWm7AYfimj-8Tw/edit
  e https://www.canva.com/design/DAG8qj64N5I/_z6YjFoJKLnykiw4ps1xDg/edit.
- 2026-10-26 — Pode usar qualquer skill e baixar o que precisar.
- 2026-10-26 — Usar o Claude in Chrome para ver links (só funciona em sessão
  no computador do Caio, com a extensão conectada).
- 2026-10-26 — Sempre deixar um navegador/servidor para o Caio acompanhar as
  mudanças (`npm run ao-vivo`).
- 2026-10-26 — Sempre verificar se não tem nada errado nem bug depois de
  qualquer mudança (itens 6 a 10).
- 2026-10-26 — Trabalho continua numa sessão no Mac do Caio (opção A), com o
  Claude in Chrome para ver Instagram, bio.site, Canva e a inspiração.
- 2026-10-26 — Personalização **com prévia da arte** na caneca.
- 2026-10-26 — **Tirar** a promoção "Leve 4, pague 3" (site, cobrança no
  servidor e testes).
- 2026-10-26 — Pode começar a parte de funcionamento e o catálogo antes da
  identidade visual ser aprovada.
- 2026-10-26 — O visual segue o **design feito no Claude Design** ("Arte
  Canecas — Loja", https://claude.ai/artifact/WffqjbpiTy843A5wjSuR6b),
  resumido em `server/docs/design.md`: estrutura da Aqui Tem Caneca com a
  identidade da cliente. Mudou o canvas, vale o canvas.
- 2026-10-26 — Pode pedir para instalar qualquer skill ou ferramenta que
  ajude. Meta: "o melhor site que a cliente vai ver na vida dela" — moderno,
  rápido, sem cara de IA (nada de degradê genérico, emoji, texto genérico,
  número ou avaliação inventada) e tudo funcionando.
- 2026-10-26 — A prévia da arte vale para **qualquer tipo de produto**
  (caneca, xícara, garrafa, copo, azulejo e o que mais ela vender), não só
  caneca.
- 2026-10-26 — O prompt completo para construir o site está em `PROMPT.md`.
- 2026-10-26 — **As páginas da loja (início, categoria, busca, produto com
  prévia e carrinho) são em React + TypeScript**, com Vite e montadas no
  servidor (SSR) para o Google. Servidor, painel, conta, pedidos e pagamentos
  continuam em JavaScript sem framework. Vale também para TS/TSX: zero
  comentário.
- 2026-10-27 — **Sempre testar o que mudou e mostrar ao Caio testando**:
  abrir o navegador do app (painel ao lado do chat) no servidor ao vivo e
  fazer o teste de verdade na frente dele (clicar, digitar, rolar, trocar a
  largura da tela), além dos testes automáticos e das capturas.
- 2026-10-27 — O site tem que funcionar 100% e ser bonito no PC e no
  celular em **qualquer largura** (não só as 5 do `conferir`), com animação
  bonita onde faz sentido e "que dê vontade de comprar".
- 2026-10-27 — **Nada de deslizar para o lado no celular** (vitrines, vantagens,
  tipos, momentos, chips): tudo cabe na tela e os produtos vão para baixo.
  O `npm run conferir` acusa se voltar.
- 2026-12-22 — O banner do topo com polaroid, flores, selo, setas e a faixa de
  vantagens **ficam**: dão cara de loja profissional. Novidade na página inicial
  soma ao que existe, não substitui.
- 2026-12-22 — **Mostrar como vai ficar antes de mudar** qualquer parte visual:
  primeiro a imagem ou a página de exemplo, depois da aprovação o código.
- 2026-12-22 — O estilo do site inteiro é o da **prateleira 3D** do presente
  guiado (peças em 3D com luz e sombra, parede rosa, madeira, ipês, placas),
  ajustado para cada lugar, inclusive na página do produto enquanto a cliente
  escolhe. Tirar "Escolha por tipo" da página inicial.
- 2026-12-22 — O 3D e as prévias têm que ser **iguais entre si e iguais à peça
  real** (catálogos em `server/docs/referencias/`), com brilho nas peças. Sem
  risquinhos nem linhas em cima delas.
- 2026-12-22 — Todas as telas com o mesmo visual, animações que dão imersão e o
  melhor desempenho possível. Plano em
  `docs/superpowers/plans/2026-12-22-site-imersivo/plano.md`.
- 2026-12-22 — **Nada de texto ou botão em cima da foto do produto**: Frente/Verso,
  "Ver em 3D" e o aviso da prévia ficam numa faixa logo abaixo dela.
- 2026-12-22 — A peça fica **centralizada pelo próprio eixo** em todo lugar
  (prévia, 3D, cartões, carrinho e busca): `noCentro` em `Peca3d.tsx`.
- 2026-12-22 — Flores e decorações das cenas têm que ter vida: flor com volume e
  miolo, folhas, pétalas caídas. Nada chapado.
- 2026-12-22 — **Cada banner e cada parte do site com a flor que combina com o tema**
  (primavera, laranjeira, cerejeira, ipês, rosas), sempre com cor viva, brilho nas
  pétalas e cara de flor de verdade. Nada apagado, embaçado ou artificial.
- 2026-12-22 — Peça personalizada só vai para o carrinho depois que a cliente marca
  a conferência (ortografia, cor, enquadramento e regra de troca), e o pedido guarda
  a hora e a versão da regra. Foto com resolução baixa avisa, mas não impede.
- 2026-12-22 — Produção e frete sempre aparecem como prazos separados. Condição
  especial vale **a partir de 10 unidades**, pelo WhatsApp.
- 2026-12-22 — **Nada confuso nem bagunçado**: o painel inteiro no mesmo visual da aba
  Produção (pouca informação por vez, uma ação principal por tela).
- 2026-12-22 — No painel, **o ícone lembra a tarefa** (objeto 3D do que ela vai fazer,
  não uma caneca com símbolo), e o que a cliente vê fica separado, em outro bloco e
  outra cor, do que só a Janaina vê. Lista seca de texto não serve.
- 2026-12-22 — **Cada tela responde primeiro, em palavras, o que a cliente veio
  saber, e depois mostra o que fazer.** A cena 3D acompanha, nunca esconde nem
  confunde a resposta.
- 2026-12-22 — Lista é para **bater o olho**: cartão baixo, imagem pequena, uma
  miniatura por item. Nada de imagem grande empurrando a informação para baixo, e
  sempre pensar em pedido com mais de um item.
- 2026-12-23 — **Tela curta não rola no computador**: entrar, pedidos vazios,
  pagamento, avisos e senha cabem inteiros na janela. O `npm run conferir`
  acusa em 1366 × 650, 1440 e 1920 px.
- 2026-12-23 — Produto novo já sai com as cores no 3D, no tom exato cadastrado,
  sem gerar imagem à mão. Peça 3D nova que troca de cor precisa das versões
  `base` e `breu` em `server/img/prateleira/`.
- 2026-12-23 — Na página do produto, **nada entre a foto e a personalização além do
  necessário**: foto, preço, cor e já o nome. O aviso de prévia ilustrativa e as guias
  de corte ficam depois da personalização (muda a regra de 2026-12-22 sobre a faixa).
- 2026-12-24 — **No celular, banner compacto como no computador**: texto e cor à esquerda,
  canecas à direita. A polaroid fica só no computador.
- 2026-12-24 — **Sem faixa de vantagens abaixo do banner** (muda a regra de 2026-12-22): ela
  repetia a barra do topo, que já fala de Pix, entrega, retirada e valor especial.
- 2026-12-24 — **Presente guiado com parede creme**: rosa igual à do banner, logo acima, parecia
  repetido. Cenas vizinhas não usam a mesma cor de parede.
- 2026-12-24 — **Entre o banner e os produtos passa a fita** (desfile): pequena, com todos os
  tipos de produto (não só canecas), nomes variados e as frases. Fundo rosa claro com borda
  de papel rasgado (marrom e degradê não agradaram) e palavras que todo mundo entende ("madrinha", não "dinda"). Ela não usa o nome da cliente.
  Ordem da página inicial: banner, fita, Mais pedidas, "Para quem é o presente?".
- 2026-12-24 — **Nunca abrir o site no Chrome do Caio**: mostrar só no navegador do Claude (painel do
  app). O `npm run ao-vivo` não abre navegador nenhum.
- 2026-12-24 — **Banner de ponta a ponta, ligado à fita**: sem cantos redondos nem margem; a borda
  de papel da fita cobre a base dele, e os dois parecem uma peça só.
- 2026-12-24 — O título "Mais pedidas" não leva o nome da cliente.
- 2026-12-24 — **Internet lenta ou sem internet não pode quebrar o site**: a peça aparece borrada
  enquanto a imagem não chega, o que falhou volta sozinho e a tela diz o que houve.
  `npm run conferir -- produto rede` testa isso.
- 2026-12-23 — A página de entrar e criar conta **não leva canecas**: segue o formato
  do site da Adriana (painel colorido com as flores e o formulário ao lado).
- 2026-12-24 — **Tela de um recado só, no celular, é uma parede inteira**: caneca na prateleira, texto
  embaixo na mesma parede e rodapé no fim da tela. Nada de rodapé no meio com vazio embaixo.
- 2026-12-24 — **Troca dos banners suave e natural**: prateleira parada, peças deslizando para o lado e
  cor da parede mudando aos poucos. Nada de emenda entre um banner e outro.
- 2026-12-24 — **A fita muda de cor junto com o banner** (muda a regra do fundo sempre rosa claro): papel num
  tom claro da parede e florzinhas da mesma flor, no mesmo ritmo da troca.
- 2026-12-24 — **Banner, fita e plaquinha combinam**: mesma flor 3D no galho, no cordão da fita e dos dois
  lados da plaquinha, trocando juntas. Um galho tem uma flor só (nada de ipê rosa no amarelo), pétala não cai em
  cima de palavra e nada passa por cima do banner.
- 2026-12-24 — **Nada chapado entre as cenas 3D**: abas, faixas, cartão de e-mail e rodapé levam peça, parede ou flor
  3D como o resto do site. Nada de botão preto, quadro solto em fundo liso ou etiquetas brancas no rodapé.
- 2026-12-24 — **Link mandado tem banner bonito e próprio**: a loja, cada categoria e cada produto com a sua imagem, no
  estilo da prateleira 3D. Sem preço na imagem, porque o WhatsApp guarda a antiga e o preço ficaria errado.
- 2026-12-24 — **Nada de azul do navegador ao tocar**: nenhum realce ou borda azul em botão, aba ou link.
- 2026-12-24 — **Banner do topo mais baixo no computador** (cerca de 500 px em tela de 1920): dá para ver a fita e o
  começo dos produtos sem rolar.
- 2026-12-24 — **Plaquinha, título e prateleira das abas no mesmo eixo, no meio da tela**, em qualquer largura. Nada
  de título solto num canto e prateleira no outro.
- 2026-12-25 — **Hora de comprar sem confusão**: na página do produto, depois de personalizar vem só conferir, quantidade e
  comprar. Mandar a prévia e pedir pelo WhatsApp ficam pequenos e lado a lado; prazo, pagamento e retirada numa lista só;
  arte exclusiva, guias de corte e código no fim. Nada de link repetido nem três botões grandes empilhados.
- 2026-12-25 — **Banner com a cor da sua flor**: título, frase e o traço à mão embaixo dela no tom da flor daquela parede.
  Campo do nome e botão são uma peça só (o botão dentro do campo), e o nome nunca aparece cortado, em nenhuma largura.
- 2026-12-25 — **Toda frase "para…" leva a produtos que lembram a pessoa**: a da fita abre a página dela, que começa pelas
  peças daquela ocasião (chopp para o pai, coração para o amor) e mistura os tipos, em vez de abrir sempre com as mesmas canecas.
- 2026-12-25 — **A fita não para com o mouse em cima**, nem nas frases, nem na plaquinha "Escolha a sua".
- 2026-12-29 — **Cara nova, mais empresarial** (exemplo em `docs/superpowers/specs/2026-12-29-cara-nova/`): o banner que
  troca sozinho no topo **continua**, com cenas de estúdio em 3D, fundo liso e sem flores. Tudo com cara de profissional: nada de
  colagem de formas, símbolo genérico ou enfeite com cara de IA.
- 2026-12-29 — **Peça sempre bem enquadrada**: inteira dentro da forma, centralizada e com folga dos quatro lados. Nada saindo da forma.
- 2026-12-29 — **A cara nova mora em outra pasta**: `~/Códigos/Janaina - Cara Nova` (ramo `claude/cara-nova`). A pasta original e o
  site no ar continuam com o visual antigo até o Caio aprovar e dizer "pode subir".
- 2026-12-29 — **Banner do topo pequeno**: metade do tamanho anterior (cerca de 240 px no celular e 290 px em tela de 1440).
- 2026-12-29 — **Peça sempre com arte impressa e colorida** nas fotos de vitrine. Caneca lisa ou só com um nome fininho parece sem vida.
- 2026-12-29 — **Nenhuma função de compra some com o visual novo**: nome nas peças, cores, estampas, estampa própria, fotos, letras, cor do
  texto, frente e verso, 3D, conferência, editar no carrinho e frete continuam iguais.
- 2026-12-29 — Na cara nova **deixam de valer** as regras de 2026-12-22 a 2026-12-25 sobre paredes coloridas, flores, fita, plaquinhas,
  prateleira das abas, borda de papel e tela inteira de parede rosa. As de funcionamento, prévia fiel, centralização, celular e
  hora de comprar continuam valendo.
- 2026-12-29 — **O que ela vê é o que ela compra**: capa, página do produto, 3D, carrinho e arquivo de produção mostram a mesma peça com a mesma arte.
- 2026-12-29 — **Mudança grande começa por um plano** e por uma página de exemplo fora da loja; a loja só muda depois da aprovação. Plano em vigor:
  `docs/superpowers/plans/2026-12-29-perfeicao/plano.md`.
- 2026-12-29 — **O corpo da peça fica no centro da imagem e a alça sobra para a direita** (mantém a regra de 2026-12-22 sobre o próprio eixo),
  sem cortar a alça. Sombra só no chão, nunca solta na parede.
- 2026-12-29 — **Toda estampa que aparece numa capa existe na loja** e dá para comprar: a peça abre com ela já escolhida.
- 2026-12-29 — **Vidro também faz sombra**: a sombra tem o formato da peça inteira, não só da tampa e do canudo.
- 2026-12-29 — **Página inicial com vida ao descer**: animação ligada à rolagem que conta algo (peças pousam, uma caneca vira fileira, os três passos viram uma
  história). Nunca atrasa preço nem botão, e com movimento reduzido tudo aparece parado e completo.
- 2026-12-29 — **Telas da cliente no visual novo**: resposta grande em palavras, uma ação principal e uma caneca com arte colorida no estúdio
  cinza. Sem plaquinha, cordão, flor nem letra cursiva nos títulos.
- 2026-12-29 — **Link, e-mails e painel no visual novo**: logo preto, estúdio cinza e laranja só na ação. O link mostra a peça com a mesma arte da capa,
  sem preço. No painel, mesmas funções e lugares; o que só a Janaina vê fica no bloco preto.
- 2026-12-29 — **Site vivo**: botões, abas, cartões e escolhas respondem ao toque; os três passos andam
  sozinhos e a cliente pode tocar para trocar a estampa. Nenhuma animação pode parar pela metade (meia letra, caneca branca), nem cobrir logo ou título.
- 2026-12-29 — **Banner com movimento de verdade**: cada banner é uma cena 3D filmada no estúdio (a caneca gira e volta com outra arte, outro nome
  e outra cor; a caixa do kit abre, guarda as peças e solta tudo de volta). Peça parada deslizando para o lado não serve. Nunca deixar a cena vazia no meio.
- 2026-12-29 — **Banners rápidos (menos de 5 segundos cada um), giro calmo e troca natural**: a passagem acontece dentro da cena, com a caneca
  girando e voltando com a arte do próximo banner enquanto a parede muda de cor. Já reprovados: roda de canecas, malabares, cambalhota (exagero) e
  um banner se dissolvendo no outro (fantasma).
- 2026-12-29 — **Cada banner com um movimento diferente**: girar na marca, acenar nos nomes, caixa que abre no kit. Nada de repetir o mesmo giro nos três.
- 2026-12-29 — **No kit, a caixa chega fechada, pousa e só então abre.** Caneca encolhendo ou sendo engolida pela caixa ficou estranho.
- 2026-12-29 — **Site inteiro com uma identidade só**: mesmas cores de fundo, mesmos títulos à esquerda, mesmos botões e um único aviso de cookies em
  todas as telas. "Pedir orçamento" só no banner e na faixa âmbar; os outros cartões dizem o que abrem.
- 2026-12-29 — **Categorias da página inicial em quadrinhos separados**, com o nome embaixo. Já reprovados: prateleira única colada no banner,
  cartão escuro na escolhida, cartões coloridos e cartões brancos saindo do banner.
- 2026-12-29 — **Banner dos nomes com movimento de câmera e kit saindo de dentro da caixa** (muda a regra do aceno): caneca pulando, acenando ou crescendo
  do nada ficou amador. As peças saem da caixa no tamanho real e pousam na frente dela.
- 2026-12-30 — **Sempre usar as skills de design e as do superpowers** em mudança visual: referência, desenho aprovado e só então o código.
- 2026-12-30 — (o giro não vale mais; o resto continua) **Página para empresas com a animação do primeiro banner**: canecas que giram e voltam com outra arte, com o logo da
  própria empresa. Nada de caneca com nome de família nessa página.
- 2026-12-30 — **Página para empresas com cenário e arte de verdade**: peças num set de estúdio com blocos e sombra, na cor da marca, e com
  artes variadas. Já reprovados: canecas soltas em fundo cinza chapado, o mesmo logo pequeno em todas as peças e etapas feitas de colagem.
- 2026-12-30 — (não vale mais: a página foi refeita em cores) **Topo da página para empresas: vitrine de estúdio com cara de foto, em cor neutra** (canecas, garrafas e presente em blocos, com sol
  marcado). O laranja fica nas peças, não no fundo. Cenas fotografadas no Blender: `server/scripts/empresas/`.
- 2026-12-30 — (não vale mais: a página foi refeita em cores) **Página para empresas em cinza neutro** (areia reprovada) **e giro calmo**: uma caneca depois da outra, devagar, com a troca de
  arte escondida atrás da alça. Já reprovado: quatro canecas girando rápido quase juntas, com metade de cada arte à mostra.
- 2026-12-30 — **Sem caneca de chopp na página para empresas**, nem nas fotos nem na lista. E só entra em foto a peça que está à venda no
  catálogo, na cor em que ela existe (a garrafa preta saiu por isso: a térmica só vem em prata e branca).
- 2026-12-30 — **Gravação 3D longa só na hora combinada**: ela ocupa a placa de vídeo e trava o Mac do Caio. Dizer quanto tempo leva e esperar o ok.
- 2026-12-30 — **Página para empresas refeita do zero** (a versão cinza com o mesmo logo em tudo foi reprovada: "horrível, muito amadora"). Já
  reprovados: peças pequenas em fundo cinza vazio e a mesma marca repetida em dezenas de miniaturas. A versão nova foi
  aprovada e está na loja: fotos coloridas com artes variadas, ocasiões e a estante com a marca.
- 2026-12-30 — **"Veja com a sua marca" é uma estante na cor da empresa**, com um nicho por peça e tons claros e escuros da mesma cor. Já reprovado:
  peças soltas num fundo de uma cor só, com blocos que quase não aparecem.
- 2026-12-30 — **Fotos da página para empresas com vida**: cor forte, branco limpo, louça brilhando como porcelana, luz de lado que dá volume e
  nicho aceso por dentro, como vitrine. Já reprovados: faixa branca de reflexo na frente da caneca, sombra dura em formato de caixa e louça fosca com
  luz igual em todo lado ("morto, não dá vontade de comprar").
- 2026-12-31 — **A caneca que acompanha a personalização é grande e bonita**: a cliente precisa ver como está ficando. A versão menor foi reprovada. Aprovada:
  faixa no topo do celular, com as opções passando por baixo. Mudança de visual é mostrada na página de antes e depois, sem mexer na loja antes da aprovação.
- 2026-12-31 — **Na página do produto, a estampa é a primeira coisa a escolher**; a cor da alça vem por último (muda a ordem de 2026-12-23). O fundo da caneca que
  acompanha clareia até o branco da página: faixa cinza com sombra dura foi reprovada.
- 2026-12-31 — **Página do produto em passos, um por vez** (Estampa, Nome, Arte, Letra e Alça), com a caneca sempre à vista. Texto nunca encosta em botão ou lista,
  nem com o nome de estampa mais comprido no celular pequeno.
- 2026-12-31 — **Barra de comprar limpa**: contador e botão com a mesma altura e os mesmos cantos, uma frase curta e o preço grande. Reprovado: duas linhas de
  letra miúda dentro do botão laranja.
- 2026-12-31 — **"Botton" e "Bottons"** em todo texto do site e do painel; o endereço `/categoria/botons` não muda.
- 2026-12-31 — **Internet lenta também precisa ser rápida**: texto, preço e foto principal primeiro, depois os botões, e só então fotos distantes e filme. Medir em internet de 400 kbps antes de colocar algo pesado.
