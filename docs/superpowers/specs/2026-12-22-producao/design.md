# Painel no visual novo

Aprovado pelo Caio em 22/12/2026 ("Pode construir"). O desenho é o
`exemplo.html` desta pasta. Este texto guarda o que o desenho não mostra.

## Para quê

A Janaina trabalha sozinha, não é técnica e usa o celular e o computador. O
painel precisa dizer em 5 segundos o que fazer agora e dar, em cada pedido,
tudo para produzir a peça certa. Nada confuso, nada bagunçado.

## Fora do escopo

Regras de pagamento, segurança, rotas que já existem e a loja. "Fotos do topo"
sai do painel porque não muda mais o site.

## Caminhos considerados

1. **Trocar só o visual por cima do HTML atual.** Mais rápido, mas mantém os
   sete contadores, as tabelas e as janelas do navegador.
2. **Refazer o painel em React.** Deixa um padrão só com a loja, mas o painel
   inteiro mudaria de uma vez.
3. **Trocar a casca e uma aba por vez, nos scripts que já existem.**
   Escolhido: cada parte fica pronta e testada, e as abas ainda não refeitas
   continuam funcionando dentro da casca nova.

## Decisões

- **Imagem da peça**: a mesma cena 3D da loja, montada no servidor
  (`cena.html`) e posta num elemento isolado (`peca-do-pedido`). Só carrega
  quando chega perto da tela.
- **Andamento do pedido**: coluna `andamento_json` em `orders`. Pedido antigo
  tem a coluna vazia, que vale "nada feito ainda".
- **Rastreio guardado**: coluna `rastreio_guardado`. Comprar a etiqueta grava
  aqui. `tracking_code`, que a cliente enxerga, só é preenchido no "Já postei".
- **Voltar etapa**: nunca envia aviso nem mexe no pagamento. Se a etiqueta já
  foi paga, o servidor exige confirmação. O e-mail de rastreio não sai de novo
  com o mesmo código; com código diferente, sai o novo.
- **Preço da etiqueta**: consultado na hora no Melhor Envio. Se o valor do
  carrinho vier diferente do mostrado, nada é comprado.
- **Arquivos**: um ZIP com uma pasta por pedido e outra por peça. Até 20
  pedidos por vez.
- **Ficha A4**: sem CPF, telefone, endereço e valores.

## Partes

1. Casca (menu e janelas) e Produção.
2. Pedidos e Clientes.
3. Produtos e Estampas.
4. Avaliações, Cupons, Vendas do mês e Ajustes da loja.

Cada parte: testes automáticos, `verificar`, `conferir`, os caminhos no
navegador em 360, 390, 768, 1440 e 1920 px, e mostrar ao Caio.
