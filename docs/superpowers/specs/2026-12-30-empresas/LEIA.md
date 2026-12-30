# Página para empresas

Aprovada pelo Caio em 30/12/2026 ("Pode passar") e passada do exemplo para a loja no mesmo dia. O exemplo antigo está no histórico, no
commit `cef823c`.

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Página, textos e mensagem do WhatsApp | `server/loja/src/paginas/Empresas.tsx` |
| Topo que gira, fotos e troca da marca | `server/loja/src/componentes/empresas/` |
| Que peças aparecem (nome e preço saem do catálogo) | `PECAS_PARA_EMPRESAS` em `server/lib/loja-dados.js` |
| Estilos | fim de `server/loja/src/estilos/loja.css` (`.pe-*`) |
| Fotos e filme | `server/img/empresas/` |
| Geradores | `server/scripts/empresas/` |

## Como a marca entra na foto

As cenas são fotografadas no Blender (Cycles) com os mesmos modelos 3D da loja. Cada uma tem quatro arquivos:

- `-marca`: a foto pronta com a marca da Arte Canecas, a primeira que aparece;
- `-foto`: a peça lisa;
- `-camadas`: onde a arte aparece, a luz sobre ela e o brilho, um embaixo do outro, em cinza;
- `-mapa`: que ponto da arte cai em cada ponto da foto, e de qual peça ele é.

`revelador.ts` junta as três últimas no aparelho da cliente (WebGL 2), só quando ela põe o logo, o nome ou uma cor. `cenas.ts` diz que
arte vai em cada peça e `artes.ts` desenha as artes a partir do logo e da cor. Sem WebGL 2, fica a foto pronta.

O giro é um filme de 3,8 segundos (`topo-giro.mp4`): em cima a cena, embaixo onde a arte aparece. Ele só toca na troca; parado, a página
mostra a foto. Os tempos de `Topo.tsx` (`DURA`, `ATRASO`) são os mesmos de `foto.py`: mudou um, mudar o outro.

Para o giro não ficar feio de novo: a arte antiga só vira a nova atrás da alça (nunca uma caneca metade de cada cor), a arte anda no mesmo
quadro do filme (`requestVideoFrameCallback`; sem ele a troca é só suave) e o primeiro e o último quadro batem com a foto parada.

## Refazer as fotos

`PASTA` é uma pasta temporária. Tudo dentro de `server/scripts/empresas/`:

1. `node --no-warnings exportar.mjs PASTA` grava as peças.
2. `blender -b --factory-startup -P foto.py -- PASTA topo 2000 96` fotografa. As outras: `equipe,eventos,clientes` em 1100, `peca-*` em 640 e
   `fila` em 1500, com 72 no fim. O filme é `filme 1600 40` (uns 10 minutos). Só o lugar da arte: `mapa:topo`, no mesmo tamanho da foto.
3. `node revelar.mjs PASTA` gera os arquivos de `server/img/empresas/`.
4. Com a loja ligada, `node marcar.mjs http://localhost:4620` faz as fotos `-marca`. Rodar também se mudar o logo ou uma arte.
5. Aumentar `VERSAO_DAS_FOTOS` em `server/js/pecas-3d.js`.

Rodar **um Blender por vez** e combinar a hora com o Caio: a gravação longa trava o Mac.

## Depende da Janaina

Prazo por quantidade, nota fiscal, tabela de valores, e se a caneca de cor cheia e o rótulo de cor na garrafa saem em todas as cores.

## Versão do zero (30/12/2026, à espera da aprovação)

O Caio reprovou a página que está na loja de testes. O exemplo novo fica em `do-zero/`: `index.html`, `exemplo.css`, `exemplo.ts` (e o
`exemplo.js` gerado). Os geradores das fotos estão em `do-zero/estudio/` com caminhos da pasta temporária desta máquina: ajustar antes de usar.
Cada foto leva uns 5 segundos. Nomes e preços do exemplo foram copiados do catálogo à mão; na loja, voltam a sair dele.

A cena "Veja com a sua marca" é a estante (`suamarca` e `suamarca_m` em `estudio/marca.py`). Ordem: gravar `sua` e `suam` (azul, com as camadas), depois
`sua@verde`, `sua@laranja`... e `suam@...`; `fotos-da-estante.mjs PASTA img` gera os arquivos `vitrine*` e `vitrineM*`; `fotos-fixas.mjs PASTA img` gera as do topo, das ocasiões e das peças (final `-3`); `juntar.mjs` gera o `exemplo.js`.
O mapa destes arquivos usa 10 bits para cada eixo (o da loja usa 11 e 9), por isso o `juntar.mjs` ajusta a leitura do `revelador.ts`. Ao passar para a
loja, levar esse ajuste e os tamanhos de texto (`TROCAS`) para o próprio código.

A luz de todas as fotos é a função `janela` (`estudio/marca.py`), que o `novo.py` também usa: luz forte de lado, luz fraca de frente que não aparece no
reflexo, um refletor em degradê só para o brilho da louça e duas luzes só para o metal. `lampada` acende cada nicho por dentro. O tratamento de cor é o
Khronos PBR Neutral: o AgX deixava o branco cinza e a cor apagada. A parede devolve menos cor para as peças (`Is Diffuse Ray`), senão o branco fica
rosado no fundo laranja. A parede com nichos redondos precisa ser malha, não curva: como curva ela suja o mapa da arte com pontinhos.
