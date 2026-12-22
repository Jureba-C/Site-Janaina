# Seu nome em tudo — desenho da nova página inicial

Data: 22/12/2026. Situação: aguardando aprovação do Caio.

## Para que serve

A Janaina vai divulgar o link no Instagram (@arte.canecasbsb) e quer que a
pessoa **compre pelo celular**. O que o site tem de mais especial é ver a peça
com o próprio nome antes de comprar, e hoje isso fica escondido no meio de uma
página longa. O Caio vai fotografar os produtos **depois**: o site precisa ficar
completo e bonito sem as fotos, e recebê-las sem novo trabalho de design.

## O que o Caio decidiu

- Primeiro banner: a pessoa digita um nome e a loja inteira aparece com ele.
- Logo abaixo: presente guiado ("Para quem é o presente?").
- Fotos novas entram só depois.
- **Os banners e as seções que já existem ficam.** O novo soma, não substitui.
- Alvo principal: celular. Nada de rolagem para o lado.

## Metas

- Digitar um nome muda as peças em menos de 200 ms num celular comum.
- Página inicial não mais alta que hoje a 390 px de largura (7.103 px).
- Nenhuma foto borrada na loja.
- LCP de laboratório da página inicial até 1,6 s, sem three.js nela.
- `npm run verificar` e `npm run conferir` sem nenhum erro.

## O que não entra

- Trocar logo, cores ou letras: a identidade da cliente continua.
- Mudar carrinho, frete, pagamento ou painel, fora o descrito aqui.
- Imagem gerada por IA, avaliação ou número inventado.
- Guardar o nome no servidor ou colocá-lo em endereço de página.

**Seria um fracasso se:** a loja parecer "sem foto", o teclado do celular cobrir
a caneca enquanto a pessoa digita, ou a página travar ao digitar.

## Caminhos considerados

| Caminho | Prós | Contras |
|---|---|---|
| **A. Seu nome em tudo** | usa o ponto forte; faz dos desenhos a atração; rende vídeo | ajuda menos quem não sabe o que dar |
| B. Presente guiado na abertura | ajuda o indeciso | um toque a mais antes dos produtos |
| C. Catálogo de fotos | impacto visual | depende das fotos |

**Escolhido: A no primeiro banner e B logo abaixo.** O C volta a ser possível com as
fotos prontas.

## A nova página inicial, na ordem

1. **Banner (fica), com um destaque novo na frente.** Os cinco banners atuais
   continuam, com setas, bolinhas e troca automática. Entra um sexto, que é o
   primeiro: "Escreva um nome e veja na caneca".
   - A caneca, o campo do nome e o botão cabem sem rolar em 360 × 640. Com o
     teclado aberto, a caneca continua à vista.
   - Fica 10 segundos antes de passar. Tocou no campo ou na cor, o banner para
     de trocar e não foge enquanto a pessoa escreve.
   - A peça é a "Caneca alça e dentro colorida"; quatro bolinhas trocam a cor da
     alça e do interior. "Personalizar esta caneca" mostra o preço e abre o
     produto já com o nome e a cor. Se ela estiver esgotada ou oculta, entra a
     primeira caneca disponível, sem as bolinhas.
   - Os outros cinco mantêm título, frase e botão. O print borrado da polaroid dá
     lugar ao desenho da peça, com o nome digitado quando ela leva nome, até
     chegar a foto do Caio.
2. **Vantagens** (fica): frete, parcelas, Pix e dúvidas.
3. **Para quem é o presente?** É a seção "Para cada momento" melhorada: os
   adesivos redondos continuam e agora, ao tocar, aparecem três ideias ali mesmo
   e "Ver tudo para…". Oito opções: Mãe, Pai, Professora, Padrinhos, Namorados,
   Noivos, Aniversário e Empresa.
   - Ideias vêm das categorias que já existem, só com produto disponível.
     Cada opção começa por um tipo diferente e nenhum produto é a primeira ideia
     de duas opções, quando houver alternativa. É automático, sem painel.
   - Categoria com menos de três tipos (Padrinhos, Noivos) completa com outros
     produtos dela mesma.
   - Sem nome digitado, a peça mostra um exemplo: Mãe, Pai, Professora,
     Padrinhos, Meu amor, Os noivos, Parabéns e Sua marca. Com nome, mostra o
     nome. O exemplo **não** vai para a página do produto: o campo abre vazio,
     para ninguém comprar "Mãe" sem querer.
   - Empresa mostra as ideias e o botão de orçamento no WhatsApp.
4. **Escolha por tipo** (fica), com os desenhos no lugar dos prints.
5. **Mais pedidas** (fica, com as abas atuais). Com nome digitado, o título vira
   "Mais pedidas com o nome Lara". São 6 produtos por aba no celular, para dar
   espaço ao que é novo.
6. **Avaliações** (fica), só quando existirem de verdade.
7. **Veja como fica antes de comprar** (fica): a demonstração e os três passos.
8. **Ipês Brasília** (fica), com desenhos em quadros retangulares no lugar dos
   arcos, até as fotos.
9. **Casamentos e empresas** (fica), com desenhos no lugar dos prints.
10. **Instagram** (fica o convite e o botão). A grade de fotos volta quando
    houver fotos boas.

## O nome

- Até 20 letras (o menor limite entre os produtos). Espaços sobrando saem.
- Fica guardado só no aparelho da pessoa e vale ao voltar. Um "x" apaga.
- Vale nos cartões da página inicial, categorias, busca, favoritos e "Combina
  com você".
- **Com nome digitado**, os cartões mostram o desenho com o nome, mesmo que o
  produto tenha foto. **Sem nome**, mostram a foto; sem foto, o desenho com
  "Seu nome".
- **O cartão mostra a mesma arte com que o produto abre.** Hoje o cartão tem uma
  flor que some ao entrar na página; isso acaba.
- As 3 peças mágicas aparecem aquecidas no cartão, para o nome ser visto, com o
  aviso "aparece com o calor". Na página, abrem aquecidas quando há nome.
- 12 produtos ficam sem nome no cartão: os 11 sem personalização (tampas, caixas
  de presente, buquês…) e a mini polaroid, que leva foto.
- Acessórios que hoje usam o desenho de uma caixa com laço sem serem caixa
  (tampa, pires, coador, difusor…) ganham cartão só com nome e preço até a foto
  chegar. Eles ficam fora da página inicial e do presente guiado.
- A página do produto abre com o nome já preenchido. Mudar o nome ali não muda o
  da loja.
- Categoria e busca ganham uma linha fina no topo, "Mostrando com o nome Lara",
  com "Trocar".

## Mandar a prévia

Botão "Mandar a prévia" na página do produto. Gera no próprio aparelho uma
imagem de 1080 × 1920 com a peça personalizada, o logo, o @ da loja e "prévia
ilustrativa".

- Onde o aparelho permite, abre a tela de compartilhar (WhatsApp, stories).
- Onde não permite, mostra a imagem para salvar e um botão de WhatsApp com o
  link do produto.
- O nome e as fotos da cliente não vão para o servidor por causa disso.

## Fotos

- Os prints provisórios (até 362 px de largura) saem da loja toda: página
  inicial, cartões, galeria e topo das categorias. Isso vale também para produto
  já salvo no painel com o endereço antigo. Os arquivos ficam no projeto.
- A imagem que aparece ao mandar o link no WhatsApp (`og-loja.jpg`) também usa um
  print. Ganha versão nova, com o desenho das canecas, o logo e "Escreva um nome
  e veja na caneca".
- Quando o Caio subir fotos pelo painel, elas aparecem sozinhas nos cartões, na
  página do produto e na seção Ipês, que usa a primeira foto de cada produto da
  coleção.
- `server/docs/FOTOS-PARA-FAZER.md` lista as fotos: quais peças primeiro, quais
  ângulos (inteira, na mão, detalhe da arte), vertical 4:5, exportadas em
  1280 × 1600 px, até 4 MB (os limites do painel), com fundo claro.

## Movimento

Um momento novo só: ao digitar, o nome troca na caneca e passa pelos produtos em
sequência rápida. As animações atuais do banner e da demonstração continuam. Com movimento reduzido, troca direto.

## Acabamento e revisão

- Estados completos: sem nome, nome longo, nome com acento ou emoji (emoji sai),
  aba vazia, sem internet, produto esgotado.
- Conferir em 320, 360, 390, 768, 1440 e 1920 px, com e sem movimento.
- Simular o navegador do Instagram e testar de verdade num iPhone e num Android
  pelo link, depois de publicar.
- Percorrer a compra inteira, do nome ao pagamento de teste.

## Antes de divulgar no Instagram ⚠️

Sem estes pontos o design fica pronto, mas a divulgação é arriscada:

1. **Hospedagem.** No plano grátis do Render, a primeira visita espera cerca de
   30 s e o banco pode sumir, **com os pedidos junto**. Decisão e custo do Caio.
2. Mercado Pago, Melhor Envio e e-mail ligados, com uma compra real de teste.
3. CNPJ, endereço, domínio e regra de troca (hoje "a confirmar"), da Janaina.

## Escolhas do Claude, para o Caio conferir

- O banner do nome é o primeiro e dura mais que os outros.
- A caneca do primeiro banner é a de alça colorida (R$ 45), por ter cores para brincar.
- Os cartões perdem a flor e ficam só com o nome, iguais à página do produto.
- Acessórios sem foto viram cartão de texto, em vez de um desenho errado.
- As palavras de exemplo do presente guiado.

## Fica com quem constrói

Nomes de arquivos e componentes, medidas exatas, tempo da animação, como guardar
o nome e como evitar redesenho demais ao digitar. O código segue as regras do
projeto: sem comentários, nomes em português, testes para regra nova.
A aba "Fotos do topo" do painel, que já não muda o site, sai do menu.

## Ordem de entrega

1. Nome na loja (guardar, cartões, página do produto).
2. Banner novo e ajustes nas seções da página inicial.
3. Presente guiado.
4. Mandar a prévia.
5. Limpeza das fotos provisórias e lista de fotos.
6. Revisão completa.

Cada etapa termina testada e salva no GitHub, na branch de trabalho. Publicar só
com o "pode subir" do Caio.
