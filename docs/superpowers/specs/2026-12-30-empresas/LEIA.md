# Página para empresas: exemplo para aprovar

Exemplo fora da loja, de 30/12/2026. A página `/empresas` da loja só muda depois do ok do Caio.

Abrir: com a loja ligada em `http://localhost:4620`, rodar `node docs/superpowers/specs/2026-12-30-empresas/servir.mjs`
e abrir `http://localhost:4650`.

## O que tem na página

1. **Topo:** vitrine de estúdio em cinza neutro (a versão em areia foi reprovada em 30/12/2026), com quatro canecas, duas garrafas e um presente. Três canecas brancas giram devagar, uma depois da outra (a preta fica parada), e
   voltam com outra arte. Tem botão de pausar; com movimento reduzido, fica parado.
2. **Veja com a sua marca:** logo, nome ou cor. Muda todas as fotos na hora, e o arquivo não sai do aparelho.
3. **Por onde começar:** equipe, eventos e clientes. "Colocar no orçamento" marca as peças daquela foto.
4. **Escolha as peças e Seu orçamento:** cada peça fotografada com a marca; o orçamento abre o WhatsApp.
5. **Do logo até a entrega:** as três etapas ao lado da foto das fileiras prontas.
6. **Antes de pedir** e **dados para cadastro de fornecedor**, com botão de copiar.

## Como a marca entra na foto

As cenas são fotografadas no Blender (Cycles) com os mesmos modelos 3D da loja. Cada uma sai em três arquivos, em `foto/`:

- `-foto`: a peça lisa;
- `-camadas`: onde a arte aparece, a luz sobre ela e o brilho, um embaixo do outro, em cinza;
- `-mapa`: que ponto da arte cai em cada ponto da foto, e de qual peça ele é.

`revelador.ts` junta tudo no aparelho da cliente (WebGL 2). `cenas.ts` diz que arte vai em cada peça e `artes.ts` desenha as artes a
partir do logo e da cor. Sem WebGL 2, aparece a foto com as peças lisas.

O giro é um filme de 3,8 segundos (`topo-giro.mp4`): em cima a cena, embaixo onde a arte aparece. Ele só toca na troca; parado, a página
mostra a foto. Os tempos de `Topo.tsx` (`DURA`, `ATRASO`) são os mesmos de `foto.py`: mudou um, mudar o outro.

## Refazer as fotos

`PASTA` é uma pasta temporária. Tudo em `direcoes/`:

1. `node --no-warnings exportar.mjs PASTA` grava as peças.
2. `blender -b --factory-startup -P foto.py -- PASTA topo 2000 96` fotografa. As outras: `equipe,eventos,clientes` em 1100, `peca-*` em 640 e
   `fila` em 1500, com 72 no fim. O filme é `filme 1600 40`. Só o lugar da arte: `mapa:topo`, no mesmo tamanho da foto.
3. `node revelar.mjs PASTA` gera os arquivos de `foto/`.

Rodar **um Blender por vez**: três juntos estouram a memória da placa de vídeo.

## Ao passar para a loja

- Nomes, medidas, preços e peças vêm do catálogo (`paginaEmpresas`), nunca escritos na página.
- A imagem que aparece antes do programa carregar precisa sair com a marca da loja, não com as peças lisas.
- Teste para a mensagem do WhatsApp e conferência em todas as larguras.

## Depende da Janaina

Prazo por quantidade, nota fiscal, tabela de valores, e se a caneca de cor cheia e o rótulo de cor na garrafa saem em todas as cores.

Para o giro não ficar feio de novo: a arte antiga só vira a nova atrás da alça (nunca uma caneca metade de cada cor), a arte anda no mesmo
quadro do filme (`requestVideoFrameCallback`; sem ele a troca é só suave) e o primeiro e o último quadro batem com a foto parada.
