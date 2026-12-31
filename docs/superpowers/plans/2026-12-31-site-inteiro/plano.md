# Plano único: site inteiro

Data: 2026-12-31. Pasta: `~/Códigos/Janaina - Cara Nova`. Nada aqui publica o site.

**Objetivo:** juntar a página do produto nova, que já está pronta na versão de teste, com tudo o que as três revisões (design visual, crítica de design e acessibilidade) acharam no resto do site, e entregar de uma vez.

**Identidade que não muda:** branco, cinza de estúdio, grafite, laranja e âmbar; Archivo nos títulos e Figtree nos textos; botão preto é a ação; laranja só em "Adicionar"; verde só no WhatsApp.

## O que foi revisto

- 19 endereços do site, em 390 e 1440 px, com medição de contraste, tamanho de toque, nomes para leitor de tela, títulos, teclado e rolagem lateral.
- Sacola, menu e filtros abertos no celular.
- Painel por dentro, com pedidos fictícios: 30 telas no celular e 29 no computador. O `npm run conferir -- painel` não achou nenhum problema.
- Contraste direto nos pixels em 296 textos de 13 páginas: nenhum reprovado.

O site não tem defeito grave fora da página do produto. O que falta é acabamento, e quase tudo se repete nos cartões de produto.

## Ordem do trabalho

Tudo é feito primeiro na versão de teste (`http://localhost:4640`). No fim, o Caio vê uma página só de antes e depois e dá um ok para passar para a loja.

### 1. Página do produto (pronta, falta passar)

Está em `docs/superpowers/specs/2026-12-31-caneca/proposta.patch`:

- caneca única que encolhe com a rolagem, foto mais nítida e brilho por cima da estampa;
- passos numerados, aviso de peça sem nome e botão de comprar sempre à vista;
- "A sua arte, aberta" em "Sobre a peça";
- correções de teclado, zoom, contorno, tamanho de toque e textos provisórios.

Falta:

- [ ] Regravar as 319 fotos de peças na nova definição. Estimativa de 5 minutos, com o Mac lento. **Só com o ok do Caio.**
- [ ] Fazer o brilho da louça para as xícaras e as outras louças redondas (hoje só existe para as canecas).
- [ ] `node scripts/prateleira/borradas.js` e aumentar `VERSAO_DAS_FOTOS`.

### 2. Cartões de produto (início, categorias, busca e presente)

Arquivos: `loja/src/componentes/CartaoProduto.tsx`, `loja/src/estilos/loja.css`.

- [ ] **Etiquetas:** quase todo cartão tem uma etiqueta preta, e ela perde o sentido. Preta só em "Mais pedida", "Últimas peças" e "Esgotado". "19 estampas" e "11 cores" viram texto discreto junto da medida.
- [ ] **Letras:** etiqueta de 10,5 para 12 px; medida, "no Pix" e parcelas de 12 para 13 px no celular.
- [ ] **Bolinhas de cor:** estão coladas no preço. Mesmo espaço em cima e embaixo, com ou sem bolinhas.
- [ ] **Toque:** o nome do produto tem 20 px de altura quando ocupa uma linha. Passa a ter 44 px de área, sem mudar o visual.
- [ ] **Botão "Personalizar" no computador:** oito botões pretos na mesma tela brigam com a ação principal. Viram brancos com borda e ficam pretos com o mouse em cima.

### 3. Página inicial

Arquivos: `loja/src/paginas/Inicio.tsx`, `BannerDoTopo.tsx`, `scripts/estudio/cenas.mjs`.

- [ ] **Banner do kit:** o filme mostra uma garrafa preta que não está à venda. Trocar por uma que existe no catálogo e regravar. Estimativa de 4 minutos, com o Mac lento. **Só com o ok do Caio.**
- [ ] **Pontinhos do banner:** área de toque de 24 × 28 para 44 px, sem mudar o desenho.
- [ ] **Botão do WhatsApp no celular:** cobre um produto logo ao abrir a página. Só aparece depois que a cliente sai do topo e, como hoje, some ao descer.

### 4. Categorias e busca

- [ ] Campo e botão de buscar no celular: de 40 para 44 px.
- [ ] Conferir filtros e resultado vazio depois da mudança dos cartões.

### 5. Página para empresas

Arquivos: `loja/src/paginas/Empresas.tsx`, `loja/src/componentes/empresas/`.

- [ ] **"Escolha as peças":** o quadradinho branco no canto da foto não diz para que serve. Passa a mostrar "+" e, marcado, o sinal de escolhido, com a mesma borda preta das outras escolhas do site.
- [ ] **Perguntas de "Antes de pedir":** trocar o triângulo do navegador pelo "+" usado no resto do site.
- [ ] Fotos, cores e textos aprovados não mudam.

### 6. Sacola, telas da cliente e rodapé

Arquivos: `loja/src/componentes/Carrinho.tsx`, `Rodape.tsx`, as páginas `.html` da cliente e `css/cliente.css`.

- [ ] **Sacola:** remover, aumentar, diminuir e "Editar" com 44 px.
- [ ] **Avaliar:** é a única tela de recado com cartão branco. Fica igual às outras.
- [ ] **Pagamento recusado:** o WhatsApp aparece duas vezes na mesma tela. Fica um.
- [ ] **Teclado:** link "Pular para o conteúdo" nas 13 páginas que ainda não têm (só a loja e as regras têm).
- [ ] **Rodapé no computador:** Loja, Ajuda e Fale com a gente são botões que não fazem nada. Viram títulos; no celular continuam abrindo e fechando.

### 7. Trocas e prazos

Arquivo: `politica.html`.

- [ ] No celular a página tem 10 mil px de altura. As partes longas abrem e fecham com um toque, e as quatro respostas curtas continuam abertas em cima. O endereço de cada parte continua funcionando.
- [ ] Duas frases "[a confirmar com a Janaina]" estão à vista da cliente. Escondo a frase e deixo a pendência anotada em `server/docs/PEDIDO-DA-CLIENTE.md`. **Não invento a regra.**

### 8. Um nome só: "botton"

- [ ] A categoria diz "Botons", os produtos dizem "Botton" e a página para empresas diz "bottons". Tudo vira "Botton" e "Bottons", na loja e no painel. O endereço `/categoria/botons` não muda, para nenhum link quebrar.

### 9. Painel

Arquivos: `js/admin-produtos.js`, `css/admin-painel.css`, `js/peca-do-pedido.js`.

- [ ] **Estampas:** a mesma estampa aparece até três vezes com o mesmo nome (caneca, garrafa e peça plana), e não dá para saber qual é qual. Cada cartão passa a dizer em que peça ela serve.
- [ ] **Estampa cortada na lista:** alguns formatos aparecem com um vazio branco no meio. Mostrar a imagem inteira.
- [ ] **Pedido com várias peças, no celular:** numa das capturas só o nome apareceu, sem a caneca. No computador apareceu certa. Descobrir se é defeito ou só a captura tirada antes da hora, e corrigir se for defeito.

### 10. Conferência que não deixa voltar

Arquivo: `scripts/conferir-site.js`.

- [ ] Acusar botão com menos de 44 px no celular, texto com contraste baixo, item selecionado pelo teclado escondido atrás de barra fixa e texto entre colchetes à vista da cliente.
- [ ] Atualizar as verificações da página do produto para a caneca que encolhe e a linha de passos.
- [ ] Teste automático para a peça sem nome e para as etiquetas dos cartões.

### 11. Entrega

- [ ] Comparar antes e depois de cada página, em 360, 390, 768, 1440 e 1920 px, e olhar as imagens.
- [ ] Ok do Caio para passar para a loja.
- [ ] `npm run construir`, `npm run verificar`, `npm run comparar-3d` e `npm run conferir` completo, sem nenhum problema.
- [ ] Atualizar `CLAUDE.md` e `REGRAS.md`, salvar no ramo de trabalho.
- [ ] Publicar só quando o Caio disser "pode subir".

## O que fica como está

- Banner, categorias em quadrinhos, três passos, faixa âmbar, Ipês, mosaico do Instagram e fotos da página para empresas: já aprovados e sem problema medido.
- Fundo da foto do produto sumindo pelos quatro lados: testado e reprovado, virou uma mancha.
- Nenhuma função nova. Isto é acabamento.

## O que pode dar errado

| Risco | Como evito |
|---|---|
| As fotos novas ficarem com a peça em lugar um pouco diferente | `comparar-3d` em todos os produtos e o teste do centro das peças |
| Mudar o cartão e quebrar a animação da página inicial | testar com e sem animação; o movimento continua nos filhos de `.peca3d` |
| A parte de trocas fechada esconder informação obrigatória | as respostas curtas ficam abertas e o texto completo continua na página |
| O Mac travar na gravação | uma de cada vez, em prioridade baixa, e paro se o Caio pedir |

## Depende da Janaina

- Regra de devolução para peça personalizada já produzida.
- Cuidados de lavagem e uso de 22 produtos.
- Prazo de produção, tabela de preço para empresas, domínio, logo em arquivo e fotos reais.

## Depende do Caio

- Testar num iPhone com o teclado aberto e com o VoiceOver ligado.
