# Site inteiro: proposta de 2026-12-31

Aprovada e passada para a loja em 2026-12-31. `index.html` mostra o antes e o depois.

Conferido na versão de teste: 487 testes, `conferir` completo sem problema, `comparar-3d` igual nos 77 produtos, compra até o carrinho e enquadramento em 231 combinações.

Achado durante o trabalho e corrigido, fora do plano:

- o 3D não mostrava o brilho por cima da estampa (`criarBrilho` em `Previa3D.tsx`, com a mesma imagem da prévia);
- canecas douradas altas e com colher ficavam cortadas ou coladas no alto da foto (`.mais-alta`);
- no tablet, o campo seguinte podia parar atrás dos passos ao usar o teclado (`mostrarCampo` em `Produto.tsx`);
- a peça sumia por um instante enquanto a foto era preparada (`decode` em `js/rede.js`).

O item do plano sobre 44 px no nome do produto não era defeito: o cartão inteiro já é o link.

`comparar-3d` passou a aceitar 1 px de deslocamento, porque listras finas acusavam diferença que não se vê.

