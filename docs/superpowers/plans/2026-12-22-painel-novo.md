# Painel novo, parte 1: casca e Produção

**Desenho:** `docs/superpowers/specs/2026-12-22-producao/design.md`

**Regras que valem em toda tarefa:** zero comentário no código; português sem
palavra técnica; alvo de toque de 44 px ou mais; nada rola para o lado; banco
compatível com pedido antigo; nenhum teste compra etiqueta nem avisa cliente.

## 1. Servidor (`test/producao-fluxo.test.js`)

- [ ] `PATCH /api/admin/orders/:ref/andamento` com `{peca, pronta}` ou
      `{marco, feito}`; marcos: `baixou`, `mandouArte`, `conferiu`, `imprimiu`,
      `avisouRetirada`. Peça que não existe: 400. Pedido não pago: 409.
- [ ] `POST …/voltar-etapa` com `{de, confirmado}`. Etapa diferente da atual:
      409. Etiqueta paga sem confirmação: 409 com `temEtiqueta`.
- [ ] `PUT …/rastreio-guardado`: guarda, não avisa, não muda a etapa.
- [ ] `POST …/postei`: única rota que tira da etapa Embalar e avisa. Repetir
      não manda outro e-mail. Sem código: 409 com `precisaRastreio`.
- [ ] `GET …/frete-atual`: preço real da etiqueta.
- [ ] `POST …/generate-label`: guarda o rastreio em vez de avisar, recusa se o
      preço mudou, tira do carrinho o que não foi pago, erro em português.
- [ ] `GET …/etiqueta`: endereço para imprimir.
- [ ] `GET /api/admin/producao/arquivos.zip?pedidos=`: pastas com nome claro.
- [ ] `GET /api/admin/pedidos/:ref/itens/:indice/cena.html?lado=&cena=`.

## 2. Painel

- [ ] `js/admin-janela.js`: janela, aviso com "Desfazer" e `peca-do-pedido`.
- [ ] `css/admin-painel.css`: casca, menu do computador e barra do celular.
- [ ] `js/admin-producao.js` e `css/admin-producao.css` no desenho aprovado.

## 3. Conferência

- [ ] Servidor falso do Melhor Envio, 8 caminhos, 5 larguras, ZIP e ficha
      comparados com o pedido.
- [ ] `PAINEL-PRODUCAO.md`, `CLAUDE.md` e `REGRAS.md` atualizados.
