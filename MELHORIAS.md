# Plano de melhorias — antes de cadastrar o resto dos produtos

Feito em 17/12/2026 a partir de três auditorias (segurança, desempenho no
celular e bugs da loja).

**Situação:** etapas 1 a 4 aplicadas na branch `claude/auditoria-celular`
(ainda fora do ar). Ficaram de fora, de propósito:
- item 20 (menos fatias e `content-visibility` nos cartões): o
  `content-visibility` deixava cartões em branco na captura; o ganho medido
  era pequeno;
- item 25 (IP real atrás do Cloudflare): precisa entrar no painel em
  produção e abrir `/api/admin/diagnostico-ip`;
- etapa 0: depende da decisão de hospedagem.

## Etapa 0 — decisões do Caio (custo)

1. **Banco de dados some no plano grátis do Render.** A cada publicação ou
   quando o servidor dorme, o `data.db` pode ser apagado: pedidos pagos,
   contas, cupons, 2FA e fotos das clientes. Opções:
   - Render Starter (US$ 7/mês) + Persistent Disk (~US$ 0,25/GB/mês) com
     `DB_PATH` apontando para o disco. Também acaba com o servidor dormindo.
   - Outra hospedagem com disco (ex.: Hostinger, já documentada em
     `DEPLOY-HOSTINGER.md`).
   - Sem pagar não existe solução segura para vender de verdade.
2. **Servidor dormindo:** primeira visita leva ~30 s. Resolve junto com o
   plano pago. Paliativo grátis: um "pinger" chamando `/api/saude` a cada
   10 min (cron-job.org).

## Etapa 1 — bugs que podem quebrar a compra

| # | Problema | Onde |
|---|---|---|
| 1 | Carrinho antigo ou corrompido no celular derruba todas as páginas | `loja/src/estado/carrinho.ts`, `Carrinho.tsx` |
| 2 | Envio de foto pode ficar preso em "Enviando…" para sempre (sem tempo limite; foto de até 15 MB no 4G) | `loja/src/estado/fotos.ts` |
| 3 | Mudar o CEP mantém o frete do CEP anterior | `Carrinho.tsx` |
| 4 | Preço do carrinho pode ficar desatualizado se a conferência falhar | `Carrinho.tsx` |
| 5 | Pix gerado e depois erro no Safari privado → cliente gera 2 Pix | `Carrinho.tsx` |
| 6 | Arrastar a foto: gesto cancelado deixa a foto "grudada" no dedo | `Produto.tsx` |
| 7 | Aviso de falha ao salvar o carrinho nunca aparece | `carrinho.ts` |
| 8 | Sessão: erro de rede manda cliente logada para o login | `sessao.ts` |

## Etapa 2 — cadastro em massa pelo painel

| # | Problema | Onde |
|---|---|---|
| 9 | Renomear uma opção ("Rosa" → "Rosa claro") trava os carrinhos com ela | `js/admin-loja.js` |
| 10 | Produto sem foto e sem prévia mostra galeria vazia | `Produto.tsx` |
| 11 | Medida no nome da variação ("100 cm") foge dos limites | `js/regras-produto.js` |
| 12 | Opção com nome vazio/repetido some sem aviso; grupo todo esgotado não marca o produto como esgotado | `js/regras-produto.js`, painel |
| 13 | Com muitas estampas, todas entram em todo produto, sem limite na tela | `lib/estampas.js`, `Produto.tsx`, painel |
| 14 | Aba Estampas perde o que foi digitado ao salvar outra; reordenar é cansativo | `js/admin-estampas.js` |

## Etapa 3 — desempenho no celular

| # | Melhoria | Ganho |
|---|---|---|
| 15 | JS/CSS da loja com cache de 1 ano (já têm hash no nome) | ~300 ms a menos para quem volta |
| 16 | 3D da home: não baixar three.js sozinho ao rolar (travada de 2 s medida em Android médio) | rolagem lisa |
| 17 | Prévia 3D do produto: parar de desenhar quando parada/fora da tela | bateria e aquecimento |
| 18 | Textura da estampa na loja em 1024 px (hoje 2048, 168 KB) e pedir `/api/estampas` uma vez só | −120 KB na home |
| 19 | Cabeçalho sem desfoque no celular (efeito caro em Android) | rolagem lisa |
| 20 | Cartões com menos fatias na curva da caneca + `content-visibility` | páginas leves com muitos produtos |
| 21 | Foto enviada reduzida no celular antes de subir (~2000 px) | envio 5–10× mais rápido |
| 22 | Botões de quantidade e setas da galeria com 44 px | toque mais fácil |

## Etapa 4 — segurança (ajustes pequenos)

| # | Ajuste | Onde |
|---|---|---|
| 23 | Link de carrinho esquecido não devolver a chave da foto da estampa própria | `lib/db.js` |
| 24 | Fotos de avaliação entrarem na fila do processador de imagens | `server.js` |
| 25 | Conferir o IP real atrás do Cloudflare (`/api/admin/diagnostico-ip`) | depende de entrar no painel |
| 26 | `npm audit fix` (1 moderada, não explorável) | dependências |

## Como cada etapa é entregue

- Cada etapa vira um commit na branch `claude/auditoria-celular`, enviado
  ao GitHub (não publica no ar).
- Depois de cada etapa: `npm run verificar`, `npm run conferir` e teste no
  navegador em 360/390 px.
- Publicar no ar só com "pode subir".

## Rodada 2 — 22/12/2026 (painel, servidor, acessibilidade e Google)

Aplicado na branch `claude/auditoria-celular` (ainda fora do ar):

**Painel e servidor:** foto nova em produto com foto provisória salva; mudar o
nome não troca mais a categoria; editar produto esgotado não o devolve à venda;
reenviar rastreio não desfaz a entrega; etiqueta recusada não marca o pedido
(resultado incerto continua marcado, para não pagar duas vezes); salvamento
recusado não apaga foto; botons nascem com molde de botton; rastreio vazio dá
erro; excluir produto apaga as fotos.

**Celular e acessibilidade:** erro da compra recebe foco; foco acompanha os
passos do carrinho; borda dos campos com contraste; banner para depois do
toque; posição da foto por controle, além de arrastar; miniatura da prévia não
cobre o botão de comprar; anúncios para leitor de tela no carrinho, envio de
foto e Pix.

**Google e compartilhamento:** com site em https, endereços usam o
`CLIENT_ORIGIN` em vez do domínio provisório; fotos de produto liberadas no
`robots.txt`; 404/429 com estilo em qualquer endereço; categoria vazia fora do
índice.

**Depende da Janaina:** prazos `[a confirmar]` em `politica.html`.
**A conferir depois de publicar:** `/robots.txt` no ar e o link de um produto
no WhatsApp.
