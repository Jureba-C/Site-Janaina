# Plano: cara nova sem nada amador

Vale para a pasta `~/Códigos/Janaina - Cara Nova`. O site no ar não muda até o Caio dizer "pode subir".
Nenhuma etapa começa antes de este plano ser aprovado.

## O que está errado hoje

| # | Problema | Causa encontrada |
|---|---|---|
| 1 | A capa mostra uma peça e o produto abre outra | Dos 77 produtos, **64** têm na capa uma arte de exemplo que é só imagem. Ela não existe na página do produto, que abre com a peça lisa e "Seu nome". Quem gosta da capa não consegue comprar aquilo. |
| 2 | Sombra estranha | A peça foi fotografada numa prateleira encostada na parede, com luz baixa de lado. A sombra vira uma silhueta solta atrás dela. |
| 3 | Cenário fraco | Parede e prateleira cinza, com uma linha dura no meio. |
| 4 | Peça fora do centro | O corpo da peça precisa ficar no meio, com a alça sobrando para a direita. Nas abas, a conta centraliza a imagem inteira, com a sombra junto. |
| 5 | Explicação sem graça | Três textos com linhas pretas, sem mostrar nada. |
| 6 | Página inicial parada | Nada acontece ao descer. |
| 7 | Telas com o tema antigo | Entrar, pedidos, acompanhar, avaliar, Pix, pago, recusado, pendente, senha, regras, 404, 429, manutenção e sem internet ainda têm parede rosa e flores. O painel, os e-mails e a imagem dos links também. |
| 8 | Partes com cara de amador | Cartão vazio "Ver tudo para a mãe", "Novidades no Instagram" só com texto e botão, vãos grandes em branco, texto do banner encostando nas peças. |

## Regra principal: o que ela vê é o que ela compra

A mesma peça, com a mesma arte, em **cinco lugares**: capa, página do produto, 3D, carrinho e arquivo de produção.

- As artes de exemplo viram **artes prontas de verdade**, na biblioteca de Estampas que o painel já tem: azulejo colorido,
  listras, faixa, corações, sol, corrida, Brasília e cor lisa.
- Cada produto ganha a sua "arte da capa". Ao abrir, ele já vem com ela aplicada e com o mesmo nome de exemplo.
  Quando a cliente escreve, o nome troca ali mesmo, na mesma letra e no mesmo lugar.
- A opção "Sem estampa" continua, assim como todas as outras escolhas: cor, fotos, estampa própria, letra, cor do texto, verso e 3D.
- Capa e página passam a usar o mesmo desenho. A imagem separada de exemplo deixa de existir, então as duas não têm como divergir.
- A Janaina pode trocar a arte da capa de cada produto no painel.
- Nome de exemplo nunca vai para o pedido. Sem nome escrito, o site avisa antes de comprar.
- Peça em que a estampa não cabe (ipê, base de madeira, buquê, coador, garrafa de vidro) abre igual à capa, sem arte.
- Caneca mágica: a capa mostra a peça já quente, com aviso, e a página abre quente também, com o botão para ver fria.

⚠️ A Janaina precisa aprovar as artes prontas, porque a cliente vai poder comprar cada uma.

## Estúdio novo

![Antes e depois](estudio-antes-e-depois.jpg)

- Fundo infinito, sem prateleira e sem linha. Luz grande e macia de cima.
- Sombra só no chão, encostada na peça. Vidro transparente de verdade, sem o tom rosado.
- As cerca de 320 fotos de peças são refeitas na mesma luz (uns 5 minutos de computador). O 3D ao vivo recebe a mesma luz.
- Corpo da peça no centro da imagem, com a alça sobrando para a direita e sem cortar, em todas as telas (decisão do Caio em 29/12).

## Animação ao descer a página

Medi o peso real de cada biblioteca, compactada:

| Opção | Peso | Vale a pena? |
|---|---|---|
| **GSAP + ScrollTrigger** | 44,5 KB | **Escolhida.** Prende a cena na tela, liga a animação ao dedo e funciona em qualquer celular. Gratuita para uso comercial. |
| CSS puro (`animation-timeline`) | 0 KB | Boa, mas só existe no Safari a partir do 26 e chegou agora ao Firefox. iPhone sem atualização ficaria sem animação. |
| Motion | 33,2 KB | Boa para botões e janelas. Mais fraca para cena presa na tela. |
| AOS | 5,3 KB | Só faz aparecer de baixo para cima, o efeito que todo site pronto tem. |
| Lenis | 6,8 KB | Fora. Muda a rolagem do celular e pode atrapalhar quem usa leitor de tela. |

Como fica, seção por seção:

1. **Banner:** ao descer, as canecas andam um pouco mais devagar que o fundo. Dá profundidade.
2. **Mais pedidas:** as peças pousam no chão uma depois da outra, com a sombra firmando junto.
3. **Pedidos em quantidade:** uma caneca vira uma fileira de canecas com a mesma marca, conforme desce.
4. **Três passos:** a cena fica presa e a caneca se transforma (abaixo). É o momento principal da página.
5. **Ipês Brasília:** a árvore cresce de leve e a sombra acompanha.
6. **Rodapé e cupom:** sem efeito, para ler e agir.

Limites para não ficar lento nem irritante:
- A biblioteca só carrega na página inicial, depois que a tela já apareceu.
- Nada fica escondido se a animação falhar. O preço e o botão de comprar nunca esperam animação.
- Quem pede menos movimento no aparelho vê tudo parado e completo.
- Meta: 60 quadros por segundo num celular simulado 4 vezes mais lento, e a primeira tela tão rápida quanto hoje.

## Explicação nova: "Do seu jeito, em três passos"

Uma caneca grande no centro, presa na tela enquanto a pessoa desce:

1. **Você monta:** o nome se escreve na caneca e a cor da alça muda.
2. **A Janaina confere:** a caneca encolhe para dentro de uma conversa do WhatsApp, com a prévia e a resposta "Pode fazer".
3. **Chega até você:** ela entra na caixa de presente, com "Enviamos para todo o Brasil ou retire na Asa Norte".

No computador, texto de um lado e cena do outro. No celular, cena em cima e texto curto embaixo. Se a cliente já escreveu um
nome na loja, é ele que aparece.

## Todas as telas no tema novo

| Grupo | Telas | Como fica |
|---|---|---|
| Entrar | entrar, criar conta, esqueci a senha, código, senha nova | Formulário limpo e um painel com o azulejo colorido da marca. Sem flores e sem caneca. |
| Recados | pago, pendente, recusado, Pix vencido, 404, 429, sem internet, manutenção, link vencido, sem pedidos | Resposta grande em palavras, uma ação principal e a peça no estúdio novo. |
| Pedido | meus pedidos, acompanhar, Pix, avaliar | Lista baixa com miniaturas, linha do tempo clara e o código Pix em destaque. |
| Regras | trocas, prazos, privacidade | Quatro respostas curtas em cima e o texto completo embaixo. |
| Fora do site | e-mails, imagem do link no WhatsApp | Logo preto, estúdio novo e laranja só na ação. |
| Painel | produção, pedidos, produtos, ajustes, vendas | Mesmas funções e lugares. Mudam cores, letras e fotos dos objetos. |

Também saem: o cartão vazio "Ver tudo", os vãos em branco e a seção do Instagram só com texto, que vira uma faixa com o
azulejo da marca até existirem fotos reais da Janaina.

## Ordem de trabalho

Cada etapa termina com teste, captura e o Caio vendo no navegador do app. Só depois começa a próxima.

1. **Página de exemplo** fora da loja: capa abrindo igual ao produto, os três passos animados e a tela de entrar. Aprovar o jeito aqui.
2. **Estúdio e centro:** refazer as fotos, o 3D e a conta do centro.
3. **Capa igual ao produto:** artes prontas, arte da capa por produto, painel, carrinho e arquivo de produção.
4. **Página inicial:** animações, três passos e as partes amadoras.
5. **Telas da cliente.**
6. **Painel, e-mails e imagem dos links.**
7. **Conferência final** e pedido de "pode subir".

## Como vou saber que está certo

- Teste novo: para os 77 produtos, a arte e o nome da capa são os mesmos da página ao abrir, do carrinho e do arquivo de produção.
- Comparação por imagem da capa com a página, produto por produto, em uma folha que o Caio pode olhar.
- Teste novo: o centro do corpo da peça fica a no máximo 2% do centro do quadro.
- Busca automática por parede rosa, flor ou letra antiga em todas as telas. O resultado tem que ser zero.
- Compra completa em celular e computador: arte da capa, estampa trocada, estampa própria, foto, verso, 3D, editar e frete.
- `npm run verificar` e `npm run conferir` sem nenhum problema, em 360, 390, 768, 1440 e 1920 px.
- Pedidos antigos continuam abrindo e baixando os arquivos.

## Para quem mexe no código

- Arte da capa: campo novo em `config.estampas` (`capa`), validado em `js/regras-produto.js`. Reaproveitar o caminho de
  `estampaVitrine` (`lib/loja-dados.js`) e o que a estampa obrigatória já faz ao abrir o produto.
- Artes: portar `scripts/estudio/artes.mjs` para `lib/estampas-exemplo.js`, com a volta de `voltaDaPeca`. Remover
  `vestidas.json` e as imagens `vestida-*`.
- Nome de exemplo: só na vitrine e na prévia, nunca em `personalizacao.nome`.
- Estúdio: `scripts/estudio/estudio.html` e `cenas.mjs` (já testados em amostra). O gerador também grava `caixas.json`, usado para conferir que a alça não é cortada; o centro continua sendo o eixo do corpo (`noCentro`).
- Animação: um arquivo `loja/src/estado/rolagem-da-home.ts`, importado depois da primeira pintura, com `gsap.matchMedia`.
- Consertar os dois problemas do último `conferir`: visita não guardada no aparelho e abas sem imagem borrada
  (código já escrito, falta testar).

## Referências

- GSAP: <https://gsap.com/pricing/> e <https://gsap.com/community/standard-license/>
- Animação de rolagem em CSS: <https://web.dev/blog/web-platform-10-2026> e <https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/>
- Comparação: <https://motion.dev/docs/gsap-vs-motion>
- Ressalvas sobre Lenis: <https://thoughtworks.com/radar/languages-and-frameworks/lenis>

## Para não esquecer antes de publicar

- As fotos refeitas têm o mesmo nome das antigas, e o aparelho da cliente guarda imagem por até 30 dias. Na etapa 7, todo endereço de `/img/prateleira`
  e `/img/painel` precisa mudar (pasta nova ou `?v=`), na loja, em `js/`, no `sw.js` e no servidor. Sem isso, quem já visitou o site vê peças antigas
  misturadas com as novas.
