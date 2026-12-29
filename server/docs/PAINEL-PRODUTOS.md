# Painel: Produtos, Estampas, Cupons e Avaliações

Cor de um produto: em Detalhes → Cores, tamanhos e preços, escolha na imagem
"Muda a cor da alça e do interior" ou "Muda a cor da peça", escreva o nome e
toque no quadradinho ao lado para escolher a cor. A peça 3D sai nesse tom
sozinha. O quadradinho começa branco: se não tocar nele, a peça fica branca.

## Passo a passo para a Janaina

**Produto novo**: Produtos → Novo produto → fotos, nome, preço → Criar produto.
Ele já aparece na loja. Depois abra cada linha de "Detalhes" para escolher
cores, medidas e o que a cliente escreve, e toque em Salvar.

**Fotos**: até 8. A primeira é a capa. "Ajustar" escolhe o que aparece no
recorte (2 × 3). Sem foto, a loja mostra a peça em 3D.

**Tirar da loja por um tempo**: abra o produto e desligue "Aparece na loja".
Para continuar aparecendo sem poder comprar, ligue "Esgotado". Só produto
criado no painel pode ser apagado.

**Ordem**: no fim da lista, "Mudar a ordem na loja". As setas andam um lugar;
tocar no número leva direto. Salva sozinho.

**Prazo, frete e descontos** e **Categorias**: também no fim da lista. Categoria
em uso não apaga; o painel diz quais produtos usam.

**Estampa nova**: Estampas → Nova estampa → arquivo de impressão, nome e
coleção. Depois, abra o produto → Estampas e ligue "Esta peça aceita estampa".

**Capa do produto**: abra o produto → Estampas → "Capa do produto". Escolha a
estampa e o nome de exemplo. É assim que a peça aparece na loja e como ela abre
para a cliente. O nome é só exemplo e nunca vai no pedido.

**Cupom**: Cupons → Novo cupom → código, desconto e para que serve. Vale na
hora. O BEMVINDA10 e o ANIVERSARIO10 são usados pela loja sozinha.

**Avaliações**: chegam depois da entrega e só aparecem na loja quando você toca
em Publicar. "Não publicar" guarda em "Fora da loja", de onde dá para publicar
depois ou apagar de vez.

Se sair sem salvar, o painel pergunta antes.

## Como funciona

- `js/admin-produtos.js` desenha as duas abas; `js/admin-loja.js` desenha e lê os
  Detalhes; os campos prontos (`campos`) ficam em `js/admin-janela.js`.
- Salvar manda só o que mudou. Se os Detalhes mudaram, a categoria vai dentro de
  `config`.
- Fotos sobem ao salvar. As que já subiram não sobem de novo se a rede cair.
- Foto de `/img/provisorias/` não aparece no editor, mas continua guardada no
  produto (a loja também não mostra).
- Imagem 3D: `GET /api/admin/products/:id/cena.html`, com a configuração já salva.
- Avaliações ficam em `js/admin-avaliacoes.js`.
- Apagar produto, estampa ou categoria e qualquer mudança em cupom pedem o código do autenticador.
