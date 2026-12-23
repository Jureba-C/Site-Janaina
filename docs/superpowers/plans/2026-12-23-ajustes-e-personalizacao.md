# Ajustes pedidos em 23/12/2026 e revisão da personalização

Regra do plano: nada vai para o ar sem o Caio dizer "pode subir". A
personalização do produto é a parte mais importante e só fecha com todos os
produtos testados.

| # | Pedido | Situação |
|---|---|---|
| 1 | Rosas mais bonitas | Feito. No ar no computador; a parede do celular está salva e falta publicar |
| 2 | Animação da prateleira de presentes | Feito e no ar |
| 3 | Tela de entrar mais profissional | Exemplo pronto em `docs/superpowers/specs/2026-12-23-entrar-e-como-funciona/`, espera aprovação |
| 4 | Sem faixa de desconto onde não precisa | Feito em 12 páginas da cliente, falta publicar. A faixa continua nas páginas da loja |
| 5 | "Veja como fica antes de comprar" com mais sentido | Exemplo "Do seu jeito, em três passos" pronto, espera aprovação |
| 6 | Banner menor no celular e no tablet | Feito, falta publicar |
| 7 | Ramo da rolagem mais bonito | Feito, falta publicar |
| 8 | Prévia flutuante maior e melhor | Feito, falta publicar |
| 9 | Chegar mais rápido na personalização | Feito, falta publicar |
| 10 | Nada errado na personalização | Testado e corrigido, falta publicar |

## Teste da personalização (item 10)

Em cada produto que aceita personalização, no celular (390 px), e nos mesmos
produtos no computador (1440 px):

1. A página abre sem erro no console e sem rolagem para o lado.
2. Cada variação, arte, letra e cor do texto pode ser tocada e fica marcada.
3. O nome digitado aparece na prévia.
4. Nada cobre a opção que a cliente vai tocar.
5. Sem marcar a conferência, o produto não entra no carrinho.
6. Com tudo certo, entra no carrinho com o nome, as escolhas e o preço certos.

Depois: foto enviada, estampa pronta, estampa criada pela cliente, nome longo,
acento e emoji.

## O que o teste achou

- "Editar" no carrinho abria o produto em branco e duplicava a peça. Corrigido,
  e o `npm run conferir` passou a testar esse caminho.
- O limite de 10 fotos a cada 15 minutos travava quem pedia vários potinhos.
  Agora são 60, e as imagens das estampas saíram do limite geral.
- O botão flutuante do WhatsApp cobria o "Adicionar" no celular. Saiu da página
  do produto no celular.
- Não testado: compra com pagamento de verdade e celular físico.

## Ordem para terminar

1. Corrigir o que o teste acusar, com teste automático quando der.
2. `npm run verificar` e `npm run conferir`.
3. Aprovação dos exemplos 3 e 5, e aplicação no site.
4. "Pode subir" e conferência no ar.
