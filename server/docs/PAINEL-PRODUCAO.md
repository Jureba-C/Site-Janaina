# Produção: passo a passo da Janaina

1. Abra o painel. "Para fazer hoje" mostra primeiro o mais urgente. Toque na frase.
2. **Aprovar**: toque em "Mandar a arte", baixe a imagem e envie no WhatsApp. Quando a cliente responder que sim, toque em "Cliente aprovou".
3. **Produzir**: toque em "Baixar tudo para produzir". Se quiser papel na bancada, "Imprimir ficha". Terminou uma peça, toque em "Esta peça está pronta". Com todas prontas, "Tudo pronto, embalar".
4. **Embalar**: marque os três itens. Depois compre a etiqueta (o preço aparece antes), imprima, leve aos Correios e toque em "Já postei". Só aí a cliente é avisada.
5. **Retirada**: "Avisar no WhatsApp" e, quando levarem, "Cliente retirou".
6. **A caminho**: quando chegar, toque em "Já chegou".

Errou? Toque em "Desfazer" no aviso, ou em "Mais opções" e "Voltar uma etapa". Voltar não avisa a cliente de novo nem mexe no pagamento.

Telas em `js/admin-producao.js` e `js/admin-janela.js` (janelas, avisos e imagem da peça); visual em `css/admin-painel.css` e `css/admin-producao.css`. A etiqueta só é comprada na Produção.

---

# Aba Produção do painel

É a primeira aba do painel: a "mesa de trabalho" da Janaina. Mostra só pedidos
**pagos** que ainda não foram entregues.

## Etapas

| Aba | Quando | O que faz avançar |
|---|---|---|
| Aprovar | alguma peça tem "quero aprovar a arte pelo WhatsApp" e a arte ainda não foi aprovada | **Mandar a arte**, depois **Cliente aprovou** (`POST /api/admin/orders/:ref/arte-aprovada`) |
| Produzir | pago, sem aprovação pendente | **Baixar tudo para produzir**, **Esta peça está pronta** em cada uma (`PATCH .../andamento`) e **Tudo pronto, embalar** (`POST .../pronto`) |
| Embalar, com envio | `pronto` e frete pelos Correios ou transportadora | conferir o pacote, **Comprar etiqueta** (`POST .../generate-label`), **Imprimir etiqueta** (`POST .../etiqueta`) e **Já postei** (`POST .../postei`). Quem posta no balcão usa "Já tenho o rastreio" |
| Embalar, retirada | `pronto` e `shipping.service_id === "retirada"` | conferir o pacote, **Avisar no WhatsApp** e **Cliente retirou** (`PATCH .../delivered`) |
| A caminho | `postado` | **Já chegou** ou "Ver se chegou" |
| Entregue | `entregue` | sai da Produção e continua em Pedidos |

Comprar a etiqueta não muda a etapa nem avisa a cliente. Isso só acontece em
"Já postei".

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

O cartão mostra **Atrasado X dias**, **Para hoje**, **Para amanhã** ou **Até**
o dia. O prazo é o que valia na compra, mesmo que o painel mude depois.

## Arquivos

"Baixar tudo para produzir" junta num ZIP a arte, as fotos, a prévia e os dados
de todas as peças do pedido. "Escolher vários" faz o mesmo com até 20 pedidos.
Conteúdo em `ESTUDIO-E-PEDIDO.md`.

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
- **Planilha completa** (todas as tabelas) fica em Ajustes da loja, "Cópia de
  segurança".

## Sem internet ou com o acesso vencido

- **Sem internet**: o painel avisa, o que estava escrito continua na tela e é só
  tocar de novo.
- **Acesso vencido** (30 minutos sem uso ou 12 horas): aparece "Seu acesso
  terminou". "Entrar" abre outra aba. Ao voltar, o painel termina sozinho o que
  ela tinha pedido, sem perder o que estava escrito (`js/admin-seguranca.js`).
- As imagens dos pedidos têm limite próprio de 3.000 a cada 15 minutos e não
  gastam as 500 chamadas do resto do site (`ROTA_DE_FOTO` no `server.js`).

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
