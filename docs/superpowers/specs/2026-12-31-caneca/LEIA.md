# Caneca única que encolhe e caneca grande melhorada

Proposta de 2026-12-31, ainda fora da loja.

- A caneca da foto fica presa no topo do celular e do tablet e encolhe junto com a rolagem (`useCanecaQueAcompanha`). No celular deitado (até 520 px de altura) continua o quadrinho no canto.
- Foto da peça com 1262 px, sombra com o dobro de amostras, brilho do estúdio por cima da estampa (`brilho-caneca.webp`) e etiqueta do nome com cantos suaves.
- O 3D ao vivo passa a ter fundo transparente e usa o mesmo fundo da página.
- Quem não escreveu o nome vê o aviso "Sua peça está sem nome" antes da conferência, com o botão que leva ao campo (`semNome` e `escreverNome`). Não impede a compra.
- Os passos são uma linha com círculos (`.passo-marca`): número no que falta, preto no atual e sinal no já visto (`feito`); em Nome, só quando há algo escrito. As abas se soltam no fim dos passos (`.passos-escolhas`).
- A barra de comprar fica presa embaixo também no tablet e no computador.
- Acessibilidade: a barra de comprar não cobre o que está em foco no teclado, o quadrinho da caneca não cobre os passos em janela baixa, a descrição da prévia diz a estampa, botões com 44 px e contornos com contraste de campo.
- Crítica de design: "Ver todas as estampas" virou link, artes alinhadas à esquerda, letra escolhida com contorno preto e nomes com 13 px. `--faixa-real` guarda a altura verdadeira da caneca presa, para os passos encostarem nela em qualquer tela. Tentado e desfeito: fundo da foto sumindo pelos quatro lados (parecia mancha).
- "A sua arte, aberta" em "Sobre a peça": `Gabarito` agora mostra sempre a área de impressão com a arte da cliente, e o link liga só as guias. "Cuidados" some quando a Janaina ainda não preencheu (antes aparecia o texto provisório).

## Para pôr na loja

1. `git apply docs/superpowers/specs/2026-12-31-caneca/proposta.patch` e copiar `brilho-caneca.webp` para `server/img/prateleira/`.
2. Regravar todas as peças: `node scripts/estudio/cenas.mjs "(larga|verso)-"` (só com o ok do Caio, ocupa a placa de vídeo).
3. `node scripts/prateleira/borradas.js`, aumentar `VERSAO_DAS_FOTOS` e fazer o brilho das outras louças redondas.
4. `npm run construir`, `npm run verificar`, `npm run conferir` e `npm run comparar-3d`.
