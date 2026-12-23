# Produtos conferidos com o catálogo (23/12/2026)

Os 77 produtos do site foram comparados com as páginas do catálogo guardadas em
`docs/referencias/` e com as tabelas de `docs/identidade.md`. As páginas 3, 11,
14 a 18 e 22 a 28 não estão guardadas: esses produtos foram conferidos só pelas
tabelas.

## O que está certo

- Nome e preço dos 77 batem. Os ml batem, menos nos dois casos marcados com ⚠️
  no item "Tamanho" abaixo.
- Prévia e 3D iguais em todos os produtos que têm peça 3D, frente e verso
  (`npm run comparar-3d`).
- Nome e frase cabem na área de impressão nos seis tipos de peça e nas cinco letras.

## O que foi corrigido

| Defeito | Como ficou |
|---|---|
| Emoji aparecia na prévia e virava um quadradinho no arquivo de produção | O site avisa na hora e não deixa ir para o carrinho |
| Nome comprido saía cortado na garrafa e vazava do azulejo e do botton | A letra diminui ou quebra em duas linhas |
| Nome no botton passava da margem de segurança | Fica sempre dentro do círculo |
| Texto claro sumia no brilho da peça escura | Ganhou uma sombra fina na prévia (não vai para a impressão) |
| Nenhum produto tinha descrição | 13 usam as frases do catálogo dela |

## O que falta a Janaina responder ⚠️

1. **Cores que o catálogo mostra e o site não deixa escolher.** Quais ela tem hoje?
   - Colorida com colher, base cônica: laranja, amarelo, vermelho-escuro, azul, preto.
   - Colorida com colher, base reta: azul, amarelo, verde, laranja, vermelho, rosa.
   - Alça coração: branca, vermelha, azul, lilás, amarela, preta. O site desenha a
     alça rosa, que não está no catálogo.
   - Tampa e base de silicone: rosa, vermelho, cinza, azul, turquesa.
   - Mágica com colher: laranja, verde, azul, vermelho, rosa, amarelo.
   - Glow: prata, dourada, azul. Faixa de glitter: roxo, turquesa, dourado.
     Perolada: prata, dourada, rosa. Neon: só a verde-limão não está esgotada.
   - Polímero colorida (R$ 35): existe no catálogo; conferir as cores.
   - Mason, chopp e whisky: transparente ou jateado. Garrafas de alumínio
     (2 bicos, básica, esportiva): branca ou prata. Copo térmico: inox ou branco.
   - Garrafa infantil: cores da tampa. Xícara Ipês: qual das quatro árvores.
2. **Tamanho.** Caneca mágica com colher: o catálogo não diz os ml (o site diz 325).
   Caneca de vidro: o catálogo diz 325 ml em cada uma e 300 ml no preço.
   Chaveiro de acrílico, quebra-cabeça, mousepad, máscara e toalhinha: sem medida.
3. **Área de impressão e peso.** Hoje são iguais para todas as peças do mesmo tipo:
   a caneca mini de 180 ml usa a mesma faixa de 240 × 95 mm da tigela de 480 ml.
   Preencher no painel → produto → Detalhes. O frete depende do peso.
4. **Descrição** dos outros 64 produtos, se ela quiser um texto próprio.
5. **Fotos**: `docs/FOTOS-PARA-FAZER.md`.

## O que ainda incomoda na prévia

- Copo de whisky: a bebida desenhada é escura e o texto preto lê mal em cima dela.
