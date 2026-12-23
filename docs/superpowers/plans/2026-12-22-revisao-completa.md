# Plano: revisão do site inteiro

Escrito em 22/12/2026, com o site novo já no ar. Cobre a loja, a compra, a
conta, as páginas de pagamento, os e-mails, o painel e o servidor.

## Andamento

Partes 2 e 3: feitas na cópia local em 22/12/2026. Resultado em `server/docs/SECURITY-AUDIT.md`. Faltam a compra com as chaves de teste do Mercado Pago, que depende das chaves, e o limite de tentativas atrás da hospedagem.

Parte 4: visual aprovado aplicado em 22/12/2026 nas telas de conta, pedidos, acompanhar, avaliar, pagamento, senha, regras, 404, 429 e manutenção. O arquivo `css/style.css` caiu de 57 KB para 16 KB porque o estilo antigo saiu. Não testado: a verificação antirrobô e o botão do Google de verdade, que dependem das chaves.

Parte 7: feita em 23/12/2026. Títulos e descrições do Google dizem só o que cada peça aceita, `robots.txt` e `llms.txt` usam o domínio certo, produto sem foto manda a peça 3D e todo link de WhatsApp abre com mensagem. Falta cadastrar o site no Google Search Console, depois do domínio próprio, e abrir os e-mails num celular de verdade.

Parte 8: feita em 23/12/2026, na cópia local com dados fictícios. O `conferir` entra no painel, abre todas as abas em 5 telas e faz um dia inteiro da Janaina no celular e no computador. Corrigidos: formulário que sumia quando o acesso vencia, imagens dos pedidos que gastavam o limite geral do site e busca da Produção pesada com 100 pedidos. Saíram as rotas das fotos do topo e outras que nenhuma tela usava; as tabelas continuam no banco. "Mensagens" e "Reconectar o Instagram" ficam no painel por decisão do Caio (23/12/2026), mesmo sem uso na loja hoje.

## O que já encontrei

Medi o site no ar uma vez, num celular simulado de 390 px, com internet de
1,6 Mb/s e processador quatro vezes mais lento.

| Página | Imagem ou texto principal aparece em |
|---|---|
| Início | 1,6 s |
| Categoria de canecas | 3,5 s |
| Produto | 1,7 s |
| Conta | 3,8 s |
| Acompanhar pedido | 1,9 s |
| Pagamento confirmado | 2,1 s |
| Política | 0,7 s |

O limite combinado no plano do site imersivo é 1,2 s.

| Achado | Onde | Parte |
|---|---|---|
| O banco some quando o plano grátis do Render reinicia ou publica | hospedagem | 1 |
| A página "Obrigada pela sua compra!" mostra "Pagamento confirmado" mesmo aberta sem pedido nenhum | `pagamento-sucesso.html` | 2 |
| O CNPJ aparece como 00.000.000/0000-00 | `politica.html` | 1 |
| Dois trechos de troca aparecem como "a confirmar com a Janaina" | `politica.html` | 1 |
| O endereço oficial da página aponta para nomedaloja.com.br | `politica.html` | 7 |
| Conta, acompanhar pedido, pagamento e 404 ainda têm o visual antigo | 13 páginas em `css/style.css` | 4 |
| O aviso de cookies tem um desenho na loja e outro nas páginas antigas | loja e páginas antigas | 4 |
| Há botões com menos de 44 px de altura em todas as páginas medidas | 45 na categoria, 23 no início, 13 no produto | 4 |
| O link do produto no WhatsApp mostra a imagem da loja, e não a peça | `og:image` do produto | 7 |
| O Mercado Pago, o helmet e o nodemailer têm versão principal nova | `package.json` | 3 |
| O `conferir` abre o painel só na tela de entrada | `scripts/conferir-site.js` | 8 |

O `npm audit` não acusa falha conhecida nas bibliotecas de produção. A
contagem dos botões é automática e inclui casos que podem ser aceitáveis. Cada
um será olhado.

## Parte 1. O que impede vender hoje

Depende de decisão ou de dado, e não de código.

- Hospedagem que guarde o banco e as fotos.
- Chaves do Mercado Pago, do Melhor Envio e do e-mail, coladas direto na hospedagem.
- Agendador externo a cada 15 minutos para as tarefas periódicas.
- CNPJ, endereço, domínio, regra de troca e prazo de produção.

Pronto quando: um pedido de teste continua no painel depois de reiniciar o servidor.

## Parte 2. Compra, do começo ao fim

Percorrer com serviços simulados e, depois, com as chaves de teste do Mercado Pago.

- Escolher a peça, personalizar com nome, foto, estampa e verso, conferir e colocar no carrinho.
- Pix, cartão e boleto: aprovado, recusado, pendente, vencido e devolvido.
- Aviso de pagamento repetido, atrasado, fora de ordem ou com valor diferente.
- Preço, desconto do Pix, cupom, faixa de quantidade e frete iguais na loja, no carrinho, na cobrança, no e-mail e no painel.
- Clique duplo, botão voltar, internet caindo no meio, duas abas abertas e produto que esgota no carrinho.
- Retirada, CEP que não existe e Melhor Envio fora do ar.
- Página de pagamento confirmado só confirma depois de consultar o pedido.

Pronto quando: cada caso tem teste automático ou percurso no navegador, e os valores batem até o centavo.

## Parte 3. Segurança

- As 155 rotas do servidor, uma por uma: quem pode chamar, o que aceita e o que devolve.
- Uma cliente tentando ver pedido, foto ou endereço de outra.
- Entrada, criação de conta, troca de senha, Google, código do painel e fim da sessão.
- Texto malicioso em nome, frase, observação, avaliação e contato, inclusive no painel, no e-mail, na planilha e no arquivo de produção.
- Envio de foto: tipo falso, arquivo enorme e muitos envios seguidos.
- Limite de tentativas funcionando com o endereço real de quem acessa, atrás da hospedagem.
- Segredos no histórico do GitHub, que é público, e nos registros do servidor.
- Dados pessoais: o que é guardado, por quanto tempo, e apagar conta de verdade.
- Cópia de segurança: restaurar uma de verdade, num banco separado.
- Bibliotecas: atualizar as pequenas juntas e as principais uma de cada vez, com teste de pagamento e de e-mail.

Os ataques de teste rodam só na cópia local, com dados fictícios.

Pronto quando: nenhuma falha alta ou média fica aberta, e cada correção tem teste.

## Parte 4. Visual e uso (UI/UX)

Um exemplo de cada tela vem antes do código, para você aprovar.

- **Telas antigas no visual da prateleira:** entrar e criar conta, minha conta, acompanhar pedido, Pix, pagamento em análise, confirmado, erro, avaliar, nova senha, política, 404 e manutenção.
- **Mesmo topo, rodapé, aviso de cookies, botão Voltar e ramo da rolagem** em todas elas.
- **Caminho da cliente nova:** chegar pelo Instagram, achar um presente, personalizar e pagar sem conhecer a loja. Anotar cada ponto de dúvida.
- **Página do produto no celular:** o que aparece junto na tela, o que cobre o quê e a ordem das escolhas.
- **Botões, campos e teclado:** 44 px, teclado certo para CEP, CPF e telefone, erro ao lado do campo.
- **Estados:** carregando, vazio, sem internet, esgotado e erro.
- **Textos:** português, tom igual em toda a loja e nenhuma promessa que a Janaina não confirmou.
- **Acessibilidade:** só teclado, leitor de tela, contraste, letra ampliada em 200% e movimento reduzido.
- **Larguras:** de 320 a 1920 px, celular deitado e navegador do Instagram.

Pronto quando: todas as telas usam o mesmo desenho e a checagem automática de acessibilidade não acusa erro.

## Parte 5. Desempenho

- Categoria e conta primeiro, porque são as mais lentas da medição.
- Imagens: tamanho certo para cada tela e só a principal com prioridade.
- Fontes: a página do produto baixa 182 KB. Carregar as letras de personalização só quando a cliente abrir a escolha.
- Programa da página: ver o que pode esperar a primeira pintura.
- 3D e estampas: memória, aquecimento e volta ao normal ao sair do 3D.
- Servidor: tempo de resposta com 100 pedidos, 200 produtos e muitas visitas ao mesmo tempo.
- Hospedagem: tempo da primeira visita depois de o servidor dormir.

Limites: principal em até 1,2 s, início com até 600 KB, nenhuma tela pulando, 3D aberto em até 1,5 s. Mede três vezes e vale a do meio.

Pronto quando: as páginas da loja e da conta passam nos limites, e o `conferir` acusa se piorar.

## Parte 6. Produtos e peças

- Os 77 produtos dos catálogos: nome, preço, medida, cor, categoria, foto e texto.
- Prévia, 3D, frente e verso, comparados com o catálogo.
- Arquivo de produção: texto, posição, medida e cor iguais à prévia.
- Nome comprido, acento, emoji, frase no limite e foto de baixa resolução.

Pronto quando: a lista de produtos está conferida, com o que falta separado para a Janaina.

## Parte 7. Google, WhatsApp e e-mails

- Título, descrição, endereço oficial, mapa do site e dados de produto para o Google.
- Link de produto no WhatsApp e no Instagram com a imagem da peça.
- Todos os e-mails: pedido, pagamento, postado, retirada, avaliação, senha, carrinho e novidades. Conferir texto, valores, links e leitura no celular.
- Mensagens prontas de WhatsApp.

Pronto quando: cada e-mail foi aberto num servidor de teste e cada link leva ao lugar certo.

## Parte 8. Painel e código

- Um dia inteiro da Janaina: pedido novo, produção, etiqueta, postagem, retirada, produto novo, cupom e mensagem.
- Painel com 100 pedidos, sem internet e com a sessão vencida no meio.
- O `conferir` passa a entrar no painel com dados fictícios.
- Código sem uso, trechos repetidos e regras de `css/style.css` que sobrarem depois da parte 4.
- `server.js` tem 5.410 linhas. Minha opinião é separar só o que a revisão precisar mexer, porque dividir tudo agora traz risco sem mudar nada para a cliente.
- Documentos conferidos com o que o site faz.

## Ensaio final

- iPhone e Android de verdade, no Safari, no Chrome e no navegador do Instagram.
- Compra de teste completa, até o e-mail e a ficha de produção.
- A Janaina usa o painel sozinha, e você anota onde ela para.

## Ordem

1. Compra (parte 2) e segurança (parte 3).
2. Visual e uso (parte 4), que muda mais telas.
3. Desempenho (parte 5), medido depois do visual pronto.
4. Produtos, Google e e-mails (partes 6 e 7).
5. Painel e código (parte 8).
6. Ensaio final.

A parte 1 corre junto, porque depende de você e da Janaina.

## Regras de cada parte

1. Primeiro uma lista do que achei, da mais grave para a menos grave, com a prova.
2. Falha de compra ou de segurança é corrigida na hora. Mudança de visual espera seu OK no exemplo.
3. Toda correção ganha teste quando for possível.
4. `npm run verificar`, `npm run conferir` e percurso no navegador no fim.
5. Salvo no ramo de trabalho. Publicar só com "pode subir".
6. Nada de compra, etiqueta, e-mail ou WhatsApp de verdade nos testes.
