# Estúdio, pedido e pacote de produção

Regras que valem na loja e no servidor ao mesmo tempo ficam em
`js/regras-produto.js` (personalização) e `js/pricing.js` (descontos). O
servidor sempre refaz a conta: o que o navegador manda não é aceito sem
conferir.

## Personalização

| Assunto | Regra | Onde |
|---|---|---|
| Cor do texto | 8 cores em `CORES_DO_TEXTO`. Só aparecem as com contraste de 3 ou mais na cor da peça escolhida. Sem escolha, o site usa a cor automática. O painel pode limitar por produto | `coresDoTexto`, `tintaDoTexto` |
| Letras | cursiva, clássica, delicada, moderna (Poppins 600) e limpa (Manrope 500). As duas novas são de licença livre (OFL). Produto que já tinha as três antigas ganhou as novas uma vez, na abertura do servidor | `LETRAS`, `liberarLetrasNovas` |
| Resolução | a partir de 200 pontos por polegada: boa. De 120 a 199: atenção. Abaixo de 120: risco, e só segue se a cliente aceitar. A medida vem do arquivo guardado no servidor e leva em conta zoom e tamanho impresso | `RESOLUCAO`, `qualidadeDasFotos` |
| Guias | corte a 3 mm e margem de segurança a 8 mm da borda (1,5 e 4 mm em peça de até 80 mm). Nas peças que dão a volta, mostra a faixa da alça e da emenda. Fechadas por padrão, nunca sobre a foto do produto | `guiasDaPeca`, `Conferencia.tsx` |
| Observação | até 240 letras, sem caracteres de controle | `validarEscolhas` |
| Conferência | obrigatória em peça personalizada. Mudou a cor, a arte ou o texto depois de marcar, a caixinha desmarca. Versão em `VERSAO_DOS_TERMOS`: mudou a regra de troca, trocar a data | `faltaAceite`, `exigirAceite` |
| Combinação sem estoque | `config.combinacoes [{variacoes, adicionais, situacao}]`. Recusada na loja, no carrinho e no pagamento | `combinacaoParada` |

Os limites de resolução, as margens das guias e o tom do dourado são escolhas
técnicas nossas. A Janaina precisa confirmar com a impressora dela.

## Retrato do pedido

`orders.items_json` guarda cada item como foi comprado e não muda se o
produto mudar depois: `id, qty, price, nome, sku, escolhas, resumo, config,
aceite {accepted_terms_at, terms_version}, qualidade, cuidados`. O frete guarda
`prazo_producao_dias_uteis`, `prazo_frete_dias_uteis` e `data_estimada`. A
regra de desconto fica em `orders.regra_desconto`. Retomar o pagamento mantém
a hora do aceite original.

## Pix e cupom

Painel → Produtos → "Cupom e desconto do Pix juntos". Três opções
(`REGRAS_DE_DESCONTO`): somar os dois (como sempre foi, e continua o padrão),
um ou outro (com cupom, o Pix não desconta) e vale o maior (no empate, vale o
cupom).

## Pacote de produção

`GET /api/admin/pedidos/:ref/itens/:n/pacote.zip` (`lib/pacote-de-producao.js`):

- `arte-para-producao.svg`: arte em milímetros, com guias;
- `originais/`: fotos da cliente e a estampa da loja;
- `previa/frente.png` e `verso.png`: desenho da prévia com as escolhas do pedido;
- `dados.json`: SKU, variante, fonte, cor, posição de cada foto, observação,
  aceite e o código de conferência (sha256) de cada arquivo.

Limites: a foto da cliente é guardada em JPG com até 3000 px no maior lado, então
PNG com fundo transparente perde a transparência. A prévia do pacote é
refeita em 2D a partir do pedido, não é a foto do cenário 3D da loja.

## Mercado Pago e Melhor Envio

- Aviso repetido do Mercado Pago não repete efeito (máquina de estados).
- **Conciliação**: a cada rodada das tarefas periódicas o servidor pergunta ao
  Mercado Pago sobre os pedidos em aberto dos últimos 10 dias. Se um aviso se
  perdeu, o pedido vira pago mesmo assim.
- `POST /api/interno/tarefas-periodicas` passa sem o cabeçalho `Origin`, porque
  serviço de agenda não manda esse cabeçalho. Quem protege a rota é o `CRON_SECRET`.
- Melhor Envio fora do ar: a loja avisa e oferece a retirada na Asa Norte.
- Dois cliques em "Comprar etiqueta" compram uma só.
