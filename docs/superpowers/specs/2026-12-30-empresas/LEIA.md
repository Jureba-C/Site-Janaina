# Página para empresas

Refeita do zero e aprovada pelo Caio em 30/12/2026 ("Pode passar"). A versão cinza anterior foi reprovada e está no histórico (commit
`4cf7804`); o exemplo que ele aprovou está no commit `a752741`, na pasta `do-zero/`.

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Página, textos, ocasiões e mensagem do WhatsApp | `server/loja/src/paginas/Empresas.tsx` |
| Estante "Veja com a sua marca" e as seis cores | `server/loja/src/componentes/empresas/Vitrine.tsx` |
| Leitura do logo e do nome, artes e montagem na foto | `marca.ts`, `artes.ts` e `revelador.ts`, na mesma pasta |
| Que peças aparecem (nome, medida e preço saem do catálogo) | `PECAS_PARA_EMPRESAS` em `server/lib/loja-dados.js` |
| Estilos | fim de `server/loja/src/estilos/loja.css` (`.pe-*`) |
| Fotos | `server/img/empresas/` |
| Geradores | `server/scripts/empresas/` |

Esta página tem títulos maiores e a faixa do pedido em verde, como no exemplo aprovado. São exceções à identidade do resto do site.

Peça esgotada, oculta ou fora da categoria Empresas some da lista, e a ocasião que usa essa peça some junto. As fotos do topo e da estante são
fixas: se uma peça sair de linha de vez, refazer a foto.

## Como a marca entra na estante

A página abre com uma foto pronta (`vitrine-marca` no computador, `vitrineM-marca` até 859 px), sem baixar mais nada. Quando a cliente põe o logo, o
nome ou uma cor, `revelador.ts` junta três arquivos no aparelho dela (WebGL 2):

- `vitrine-<cor>`: a foto da estante naquela cor, com as peças lisas;
- `vitrine-camadas`: onde a arte aparece, a luz sobre ela e o brilho, um embaixo do outro, em cinza;
- `vitrine-mapa`: que ponto da arte cai em cada ponto da foto (10 bits por eixo) e de qual peça ele é.

O logo escolhe a cor mais parecida das seis. Sem WebGL 2, fica a foto pronta e a página avisa que o logo pode ir pelo WhatsApp.

## Refazer as fotos

`PASTA` é uma pasta temporária. Tudo dentro de `server/scripts/empresas/`:

1. `node --no-warnings exportar.mjs PASTA` grava as peças e `node artes.mjs PASTA` grava as artes das fotos.
2. `blender -b --factory-startup -P vitrine.py -- PASTA vitrine 1800 40` e `vitrineM 1000 40` (azul, com as camadas); depois as outras cores, só a foto:
   `vitrine@verde,vitrine@laranja,vitrine@vinho,vitrine@amarelo,vitrine@preto 1800 32` e o mesmo com `vitrineM@…` em 1000.
3. `blender -b --factory-startup -P fotos.py -- PASTA topo 2000 40`; `topoM,ocasiao-chegada,ocasiao-evento,ocasiao-fim-de-ano` em 1000; `peca-…` em 640.
4. `node revelar.mjs PASTA` gera os arquivos de `server/img/empresas/`.
5. Com a loja ligada, `node marcar.mjs http://localhost:4620` refaz as duas fotos `-marca`. Rodar também se mudar uma arte.
6. Aumentar `VERSAO_DAS_FOTOS` em `server/js/pecas-3d.js`.

Cada foto leva uns 5 segundos. Rodar **um Blender por vez**, em blocos de menos de um minuto: gravação longa trava o Mac.

A luz de todas as fotos é a função `janela` (`vitrine.py`), que o `fotos.py` também usa: luz forte de lado, luz fraca de frente que não aparece no
reflexo, um refletor em degradê só para o brilho da louça e duas luzes só para o metal. `lampada` acende cada nicho por dentro. O tratamento de cor é o
Khronos PBR Neutral: o AgX deixava o branco cinza e a cor apagada. A parede devolve menos cor para as peças (`Is Diffuse Ray`), senão o branco fica
rosado no fundo laranja. A parede com nichos redondos precisa ser malha, não curva: como curva ela suja o mapa da arte com pontinhos.

## Depende da Janaina

Prazo por quantidade, nota fiscal, tabela de valores, e se a caneca toda colorida e a arte colorida na garrafa saem em todas as cores.
