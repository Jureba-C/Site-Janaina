# Produtos conferidos com o catálogo

## Segunda conferência (25/12/2026)

As 29 páginas do catálogo atualizado da Janaina foram lidas e comparadas com os 77
produtos. O que mudou no site:

| Produto | Antes | Agora |
|---|---|---|
| Caneca Perla 280 ml | no site | saiu do catálogo; no lugar entrou a Caneca alça e borda dourada 325 ml, R$ 60 |
| Caneca alça e borda dourada 440 ml | mesmo nome da nova | "Caneca alça e borda dourada grande", R$ 90 |
| Base de madeira com mini buquê | R$ 17 | R$ 30 |
| Mousepad | R$ 35 no "com apoio" e R$ 37 no ergonômico | R$ 35 no ergonômico e R$ 37 no retangular com apoio, com as medidas |
| Tampa de bambu, pires de madeira, garrafa com porta-celular | à venda | esgotados; a tampa também saiu dos adicionais |
| Garrafa térmica rosa fosco | à venda | esgotada (não está mais no catálogo) |
| Perolada rosa e garrafa 900 ml branca | à venda | esgotadas |
| Perolada e neon | normal | aviso de últimas unidades |
| Garrafa 900 ml | "com porta-celular" | "com tampa emborrachada" (a do porta-celular era só a branca) |
| Máscara de neoprene | 1 unidade | mínimo de 2 |
| Toalhinha | "bordado com nome" | nome e arte impressos, como nas fotos do catálogo |
| Mini polaroid | aceitava texto | foto e música do Spotify |
| Caixa de presente e cesta | sem personalização | nome ou frase na parte de fora e na frente |
| Ipê artesanal, mini coador | sem escolha | cor amarela, roxa ou rosa; base de madeira ou todo de metal |
| Chaveiro "com tessel" | mesma imagem | aparece com o tessel |

Todos os 77 têm peça 3D. As que faltavam foram feitas a partir das fotos do catálogo
(`scripts/prateleira/lembrancas.js`), então nenhuma página mostra mais quadro vazio.

### Confirmar com a Janaina ⚠️

1. A Perla branca e a garrafa rosa fosco saíram mesmo de linha?
2. Mousepad retangular com apoio: o catálogo diz "23,5x218,5cm". O site usa 21,5 × 23,5 cm.
3. Tamanho da área de impressão da toalhinha, da máscara, do quebra-cabeça e da frente da
   cesta (o site usa 24 × 12 cm na cesta).
4. Cores do tessel e do mini buquê que ela tem hoje.
5. Produtos do catálogo que não estão no site: porta-retratos (R$ 30 a R$ 50), necessaire
   (R$ 55), caixa branca 26×17×8,5 (R$ 35), agenda (R$ 60), cadernos (R$ 49 e R$ 60),
   caderneta (R$ 28), planner (R$ 70), camiseta (R$ 40 e R$ 45) e body (R$ 38).

## Primeira conferência (23/12/2026)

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
4. **Descrição** dos outros produtos, se ela quiser um texto próprio.
5. **Fotos**: `docs/FOTOS-PARA-FAZER.md`.
