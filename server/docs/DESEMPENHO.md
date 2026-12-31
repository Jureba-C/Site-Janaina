# Desempenho

Rodada de 22/12/2026. Medido no Mac com um celular simulado: tela de 390 × 844, internet de 1,6 Mbps, 150 ms de espera e processador 4 vezes mais lento. Cada tela foi aberta três vezes e vale a do meio.

## Limites

Imagem ou texto principal em até 1,2 s, página inicial com até 600 KB, nenhuma tela pulando e 3D aberto em até 1,5 s.

## Antes e depois

| Tela | Principal (ms) | Pulo | Peso (KB) |
|---|---|---|---|
| Início | 1056 → 1020 | 0,001 → 0,001 | 690 → 663 |
| Categoria | 1364 → 1000 | 0 → 0 | 660 → 633 |
| Busca | 1384 → 1012 | 0 → 0 | 664 → 637 |
| Produto | 1288 → 1296 | 0 → 0 | 565 → 460 |
| Conta | 1364 → 1192 | 0,001 → 0,001 | 318 → 292 |
| Meus pedidos | 568 → 1272 | 0,186 → 0 | 565 → 273 |
| Meus dados | 572 → 1308 | 0,118 → 0,017 | 479 → 277 |
| Pedido com 3 peças | 2320 → 1696 | 0,142 → 0,002 | 820 → 665 |
| Pedido a caminho | 2608 → 1920 | 0,102 → 0,001 | 455 → 300 |
| Avaliar | 1004 → 1012 | 0,001 → 0,001 | 270 → 245 |
| Pix | 1972 → 812 | 0,359 → 0,001 | 400 → 158 |
| Pagamento confirmado | 1428 → 1132 | 0,001 → 0,001 | 351 → 245 |
| Pagamento recusado | 1320 → 1132 | 0,022 → 0,022 | 260 → 234 |
| Senha nova | 1272 → 1148 | 0,001 → 0,041 | 261 → 235 |
| Regras | 1012 → 720 | 0,011 → 0,011 | 401 → 237 |
| Página não encontrada | 1352 → 1136 | 0,019 → 0,019 | 248 → 221 |

Em Meus pedidos e Meus dados o número subiu porque a medida mudou de alvo: antes ela parava no primeiro texto da tela, agora conta o aviso de cookies.

## O que ainda passa do limite

- Início: 663 KB. O que sobra é imagem (422 KB).
- Produto: 1,3 s. É a parede da cena.
- Pedido com 3 peças e pedido a caminho: 1,7 s e 1,9 s na parede da cena. A situação do pedido, em palavras, aparece com cerca de 1,1 s.

## 3D e servidor

- O 3D abre em 1,37 a 1,43 s, a 60 quadros por segundo, e a memória volta a 9,3 MB depois de abrir e fechar quatro vezes.
- Com 20 visitas ao mesmo tempo, o tempo do meio do início caiu de 73 para 20 ms, da categoria de 104 para 24, da busca de 112 para 25 e do produto de 67 para 16.
- No Render gratuito, a primeira visita depois de o servidor dormir levou 19,5 s. Isso só muda com uma hospedagem que não dorme.
- Não medido: 200 produtos, lista da Produção no painel e celular de verdade.

## O que ficou

| Mudança | Onde |
|---|---|
| Letras com só os caracteres do português; o arquivo completo vem apenas quando aparece outro caractere | `css/fonts.css`, `loja/src/estilos/loja.css`, `css/fonts/*-pt.woff2` |
| Imagem de estado escondido só baixa quando o estado aparece | `loading="lazy"` nas páginas da cliente |
| Só a imagem principal tem prioridade | `fetchpriority="high"`, `prioridade` em `CartaoProduto.tsx` |
| Estilos de letra do produto só carregam quando a cliente chega neles | `.letras` em `loja.css` |
| Pedido abre sem esperar a sessão | `js/acompanhar-pedido.js` |
| Altura reservada enquanto a tela enche | fim de `css/cliente.css` |
| Página igual não é desenhada de novo | `corpoDaPagina` em `lib/loja-ssr.js` |

A página guardada usa como chave todos os dados dela, a versão do programa e o ano. Mudou preço, produto, estoque, prazo ou avaliação, a chave muda e a página é refeita na hora. Ficam no máximo 60.

## O que foi testado e desfeito

| Ideia | Resultado | Motivo |
|---|---|---|
| Pré-carregar as letras nas telas da cliente | conta 1172 → 1580 ms, Pix 808 → 1024 ms | disputa a internet com a imagem principal |

Sem testar: trocar as imagens para AVIF ou comprimir mais, pelo risco com cópias guardadas e pela perda de qualidade.

## Vigia

`npm run conferir` acusa tela que pula mais de 0,1, imagem baixada sem aparecer nas telas da cliente e arquivo completo de letras baixado sem precisar. `test/desempenho.test.js` confere as páginas guardadas e os caracteres das letras. O `conferir` não mede tempo nem peso, porque o tempo varia de um computador para outro.

## Internet ruim

- **Peça borrada na hora.** Cada peça e parede tem uma miniatura de 32 ou 56 px dentro da própria página (`--borrao`), então a caneca aparece junto com o texto. Quando a imagem chega, o borrão some. As miniaturas ficam em `loja/src/modelo/borradas.json` e são refeitas pelo `scripts/prateleira/gerar.js`; à mão: `node scripts/prateleira/borradas.js`.
- **O que falhou volta sozinho.** `js/rede.js` pede de novo a imagem ou o estilo depois de 2, 5, 12 e 30 segundos, e na hora em que a internet volta. O programa da loja também tenta de novo (`entrada-cliente.tsx`). Se nem assim vier, aparece "A página não carregou inteira" com o botão Recarregar.
- **Sem internet.** `sw.js` guarda no aparelho as páginas da loja já abertas, com as imagens. Com internet, a página sempre vem nova; a guardada só entra se a conexão cair, passar de 10 segundos ou o servidor der erro. O preço é conferido de novo no carrinho. Página nunca aberta mostra `sem-internet.html`.
- **Versão antiga na tela.** Aba que ficou aberta, ou página guardada mostrada enquanto o servidor acorda, continuaria com o programa antigo. `conferirVersao` (`js/rede.js`) compara os arquivos da página com `js/loja/manifesto.json` ao abrir e ao voltar para a aba: se mudou e a cliente ainda não tocou em nada, a página se atualiza sozinha uma vez; se já estava usando, aparece "O site foi atualizado" com o botão Recarregar, para não apagar o que ela fez.
- **O que nunca é guardado:** conta, pedidos, pagamento, painel e qualquer `/api/`, menos as fotos dos produtos e as estampas.
- **Mudou `sw.js` de um jeito que não combina com o que está guardado:** troque o número no nome das gavetas (`paginas-1` vira `paginas-2`), e o aparelho apaga as antigas. Para desligar de vez, publique um `sw.js` que só apague as gavetas e chame `self.registration.unregister()`; apagar o arquivo não basta.
- O navegador de dentro do Instagram no iPhone pode não aceitar o `sw.js`. Lá continuam valendo a peça borrada, as novas tentativas e o aviso.

## Rodada de 31/12/2026: travamento e internet muito lenta

Celular simulado de 390 px. "Travado" é o tempo em que a tela não responde logo depois de abrir (internet de 1,6 Mbps, processador 4 vezes mais lento). "Botões" é quando o programa da loja assume a página numa internet de 400 kbps com 400 ms de espera.

| Tela | Travado (ms) | Botões (s) |
|---|---|---|
| Início | 717 → 138 | 27,7 → 15,8 |
| Categoria | 780 → 307 | não medido antes → 13,0 |
| Produto | 644 → 71 | 14,3 → 11,8 |

No início, na categoria e no produto, o texto e a imagem principal aparecem em 3,6 a 3,9 s nessa internet de 400 kbps. Em `/empresas` o texto vem em 3,3 s e a foto do topo em 6,2 s.

| Mudança | Onde |
|---|---|
| A estampa é curvada uma por vez, só perto da tela (700 px) e nunca duas vezes | `pedirCurva` e `useEstampaCurva` em `Previa.tsx`; dentro de janela (`dialog`) é na hora |
| O programa da loja não espera mais todas as imagens | `quandoForPreciso` em `entrada-cliente.tsx` |
| Foto a mais de uma tela de distância espera o programa chegar ou a cliente rolar | `segurarFotosDistantes` em `entrada-cliente.tsx` |
| Estampa leve (480 px, `&w=480`) nas listas; a grande só perto da tela. Página do produto, imagem da prévia, imagem do link e arquivo de produção usam sempre a grande | `leve` em `lib/estampas.js` |
| Filme do banner, animações da rolagem e miniaturas borradas só depois que a página carrega | `carregou` em `loja/src/estado/carregou.ts` |
| Sem filme em 2G, 3G fraco, economia de dados ou quando a página leva mais de 8 s para carregar (vale para iPhone, que não informa a internet) | `INTERNET_LENTA` em `BannerDoTopo.tsx` |
| Letra dos títulos com os pesos 700 a 800 e as larguras 100% a 112,5%: 103 → 45 KB | `css/fonts/archivo-titulos.woff2` |

Título com peso fora de 700 a 800 ou largura fora de 100% a 112,5% sai errado: refaça a letra antes. A medição usa HTTP/1.1; na hospedagem com HTTP/2 a ordem dos arquivos pode ser melhor. Dividir o programa por página não foi feito: mais da metade dele é o React.

```bash
fonttools varLib.instancer css/fonts/archivo.woff2 wght=700:800 wdth=100:112.5 -o /tmp/a.ttf
pyftsubset /tmp/a.ttf --unicodes='*' --layout-features='*' --flavor=woff2 --output-file=css/fonts/archivo-titulos.woff2
```

## Refazer as letras

Trocou uma letra, refaça o `-pt` a partir do `-latin` com o fonttools:

```bash
pyftsubset css/fonts/NOME-latin.woff2 --unicodes="FAIXA" --layout-features='*' --flavor=woff2 --notdef-outline --output-file=css/fonts/NOME-pt.woff2
```

`FAIXA` é o `unicode-range` do `-pt` em `css/fonts.css`. O arquivo completo continua necessário para a prévia, a imagem da peça e a marca.
