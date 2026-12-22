# Produção: passo a passo da Janaina

1. Abra o painel. "Para fazer hoje" mostra primeiro o mais urgente. Toque na frase.
2. **Aprovar**: toque em "Mandar a arte", baixe a imagem e envie no WhatsApp. Quando a cliente responder que sim, toque em "Cliente aprovou".
3. **Produzir**: toque em "Baixar tudo para produzir". Se quiser papel na bancada, "Imprimir ficha". Terminou uma peça, toque em "Esta peça está pronta". Com todas prontas, "Tudo pronto, embalar".
4. **Embalar**: marque os três itens. Depois compre a etiqueta (o preço aparece antes), imprima, leve aos Correios e toque em "Já postei". Só aí a cliente é avisada.
5. **Retirada**: "Avisar no WhatsApp" e, quando levarem, "Cliente retirou".
6. **A caminho**: quando chegar, toque em "Já chegou".

Errou? Toque em "Desfazer" no aviso, ou em "Mais opções" e "Voltar uma etapa". Voltar não avisa a cliente de novo nem mexe no pagamento.

Telas em `js/admin-producao.js` e `js/admin-janela.js` (janelas, avisos e imagem da peça); visual em `css/admin-painel.css` e `css/admin-producao.css`. A etiqueta só é comprada na Produção. As seções abaixo que citam a tela antiga valem só para regras e planilhas.

---

# Aba Produção do painel

É a primeira aba do painel: a "mesa de trabalho" da Janaina. Mostra só pedidos
**pagos** que ainda não foram entregues.

## Etapas

| Etapa | Quando | Botão que avança |
|---|---|---|
| Aprovar arte | alguma peça tem "quero aprovar a arte pelo WhatsApp" marcado e a arte ainda não foi aprovada | **Cliente aprovou** → `POST /api/admin/orders/:ref/arte-aprovada` (grava `arte_aprovada_em`) |
| Produzir | pago, sem aprovação pendente | **Ficou pronto** → `POST /api/admin/orders/:ref/pronto` (`fulfillment_status = 'pronto'`, grava `pronto_em`) |
| Prontos (envio) | `pronto` e frete pelos Correios/transportadora | **Comprar etiqueta** ou colar o rastreio (rotas que já existiam) → vira `postado` |
| Prontos (retirada) | `pronto` e `shipping.service_id === "retirada"` | **Avisar que está pronto** (WhatsApp com mensagem pronta) e **Cliente retirou** (`PATCH .../delivered`) |
| A caminho | `postado` | **Conferir entrega** / **Marcar entregue** (rotas que já existiam) |
| Entregue | `entregue` | some da aba; continua em "Vendas e pedidos" |

As rotas novas pedem login de admin, verificação em duas etapas e origem do
próprio site (como as outras do painel). Pedido não pago ou já postado
devolve 409.

A etapa é calculada em `lib/etapas-pedido.js` (`etapaDoPedido`), a partir de
`status`, `fulfillment_status` e `arte_aprovada_em`. Pedidos antigos sem as
colunas novas continuam funcionando.

## Prazo

Data limite = dia do pagamento (horário de Brasília) + dias úteis de
produção. O número é o mesmo "Prazo de produção (dias úteis)" da aba
Produtos, que a loja mostra para a cliente; se estiver em branco, o painel usa
**5**. Dias úteis pulam sábado, domingo, feriados nacionais e os móveis
(carnaval, Sexta-feira Santa, Corpus Christi). Feriados só do DF não entram.

A data do pagamento fica em `orders.pago_em` (gravada quando o Mercado Pago
confirma). Pedidos pagos antes desta mudança usam a data de criação.

Selo em cada cartão: **Atrasado X dias** (vermelho), **Vence hoje**,
**Vence amanhã** ou **Faltam 2 dias** (amarelo) ou **Faltam X dias**. O cartão
ganha a mesma cor, e os contadores "Vencem logo" e "Atrasados" filtram a fila.
O prazo é o que valia na compra, mesmo que o painel mude depois.

## Pacote completo

Botão em cada peça, em Aprovar arte e Produzir: baixa um ZIP com a arte, as
fotos, a prévia e os dados. Conteúdo em `ESTUDIO-E-PEDIDO.md`.

## Planilhas e impressão

- **Planilha de produção** (`/api/admin/planilha-producao.xlsx`): uma linha
  por peça dos pedidos em Aprovar arte, Produzir e Prontos, ordenada pelo
  prazo.
- **Planilha de envios** (`/api/admin/planilha-envios.xlsx`): pedidos prontos
  para postar (sem retirada), com endereço completo, CPF e serviço.
- **Lista de postagem**: página para imprimir com os pacotes prontos para
  postar e um quadradinho para marcar na agência.
- **Estampa**: a peça mostra "Estampa: nome" e um link "Estampa original"
  para baixar o arquivo em alta. O arquivo de produção (SVG em mm, 240 × 95
  na caneca) já traz a estampa cobrindo o gabarito, com o nome/frase em
  curvas por cima, numa etiqueta lisa. A planilha de produção tem a coluna
  "Estampa".
- **Estampa criada pela cliente**: a peça mostra "Estampa: padrão de flores"
  (ou "imagem enviada"). No arquivo de produção, o padrão sai em vetor no
  tamanho real do produto (desenho e espaço em mm), com a foto original da
  cliente quando ela usou foto; a imagem inteira sai cobrindo o gabarito,
  cortada pelo centro. A foto também aparece na lista de fotos do pedido.
  O tamanho do gabarito é o "Área de impressão" do produto.
- **Backup completo** (a planilha antiga com todas as tabelas) foi para
  "Loja e configurações".

## Celular

Abaixo de 1200 px as etapas viram abas com o número de pedidos; a partir de
1200 px aparecem as 4 colunas lado a lado.

## Abas Pedidos e Clientes

- **Pedidos** é para consultar: procurar por nome ou número, ver valores, copiar
  dados da cliente, baixar a arte e falar no WhatsApp. Produzir, comprar etiqueta
  e postar é sempre na Produção (botão "Abrir na Produção").
- "Compras sem terminar" reúne quem começou a pagar entre 1 hora e 14 dias atrás.
- "Corrigir o rastreio" manda o código novo por e-mail para a cliente.
- Só dá para apagar pedido que nunca foi pago nem devolvido.
- **Clientes** junta quem comprou, quem criou conta e quem pediu o cupom. As
  planilhas ficam em "Baixar listas" e respeitam o filtro e a busca da tela.
- "Comprar outra etiqueta" (Produção, Mais opções) gasta saldo de novo e só
  aparece quando o pedido já tem etiqueta.
