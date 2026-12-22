# Plano: 3D certo, visual igual, animações e site leve

Escrito em 22/12/2026. Nada daqui entra no site antes de o Caio ver o exemplo de cada etapa.

## O que eu encontrei

**O botão "Ver em 3D" mostra outra peça.** A prévia usa um modelo e o 3D usa outro, mais simples. Isso acontece nos 51 produtos com 3D. Na caneca de alça de coração, o 3D mostra uma alça comum. O chopp perde a bebida e a torre vira uma xícara só. Imagens: `previa-e-3d-1.png` e `previa-e-3d-2.png`.

**Muitas prévias não são a peça que a Janaina vende.** Comparei com os catálogos dela em `server/docs/referencias/`. Quase todas as garrafas usam o mesmo desenho.

**Lembranças e acessórios têm desenho genérico.** Mousepad, toalhinha, máscara e quebra-cabeça aparecem como uma placa. O potinho do amor aparece como caixa de madeira. Sete acessórios não têm imagem nenhuma. Imagem: `sem-3d.png`.

**Conta, pedido, pagamento e avisos ainda têm o visual antigo.** São telas claras com um cartão branco, sem parede, prateleira ou peça.

**O site já é rápido.** Medi num celular lento simulado, com o servidor neste computador:

| Página | Imagem principal aparece em | Tudo que baixa |
|---|---|---|
| Início | 0,98 s | 664 KB |
| Categoria | 1,19 s | 533 KB |
| Produto | 1,06 s | 601 KB |
| Conta | 1,17 s | 206 KB |

A rolagem não perdeu nenhum quadro. O 3D abriu em 1,4 s. Falta medir num celular de verdade e no site no ar.

## Etapa 1. Brilho e 3D certo

Feita em 22/12/2026. O comparador é `npm run comparar-3d`. A Caneca Perla (id 6) não aparece nos catálogos e segue como caneca branca até a Janaina mandar foto.

1. **Brilho nas peças.** Porcelana com o reflexo da janela, metal com cara de metal e base do ipê envernizada. Peças foscas continuam foscas. O exemplo está em `brilho.png`.
2. **Um modelo só para a prévia e para o 3D.** Os modelos saem de `server/scripts/prateleira/cena.html` para um arquivo usado pelo gerador de imagens e por `Previa3D.tsx`.
3. **O 3D abre no mesmo lugar da prévia.** Mesma parede, mesma prateleira, mesmo tamanho. A peça gira e a parede fica parada.
4. **Modelar as peças do catálogo:**
   - Canecas: Imperial, Perla, base quadrada roxa, borda dourada, com colher, tampa e base de silicone, Glow, faixa de glitter, perolada, neon, espelhada, tigela e mini.
   - Vidros: caneca de vidro, Mason Jar, jateado, vidro com tampa de bambu, chopp, taça de cerveja e whisky.
   - Xícaras: Ipês, torre no suporte de metal, off white empilhável, kits, mágica e Petit fosca.
   - Garrafas: 2 bicos, básica, esportiva, mosquetão, inox, térmica, glitter, infantil, tampa de bambu, porta-celular, rosa fosco, 900 ml, vidro com difusor, copo térmico e inox com tampa.
5. **Peças sem foto de referência.** Lembranças e acessórios esperam uma foto da Janaina. Até lá, a página não mostra uma peça de outro formato.

**Pronto quando:** cada produto mostra a mesma peça na prévia, no 3D e no carrinho. Nome, foto, estampa, verso e cor ficam no mesmo lugar nos dois. Um teste fotografa todos os produtos e acusa diferença.

## Etapa 2. O mesmo visual em todas as telas

| Tela | Como fica |
|---|---|
| Entrar e criar conta | Parede rosa com a prateleira no lugar do bloco marrom |
| Minha conta e pedidos | Cada pedido mostra a peça comprada, com o nome |
| Acompanhar pedido | A peça anda pela prateleira conforme a etapa do pedido |
| Pix e pagamento em análise | Peça na prateleira ao lado do código |
| Pedido confirmado | Caixa de presente com laço e o nome da cliente |
| Erro no pagamento, 404 e link vencido | Prateleira vazia com ipê e o caminho de volta |
| Avaliar | A peça comprada acima das estrelas |
| Políticas | Só o topo muda. O texto continua fácil de ler |
| Topo do celular | Fundo inteiro, sem o texto da página passando por trás do logo |

O painel da Janaina fica como está, porque é ferramenta de trabalho.

## Etapa 3. Animações

1. **Do cartão para o produto.** A caneca cresce do cartão até a página do produto. Navegador antigo abre a página do jeito normal.
2. **Girar para ver o verso.** A peça gira de verdade ao tocar em "Verso".
3. **Nome escrito na peça.** O nome aparece como se fosse escrito à mão.
4. **Reflexo que se move.** A luz passa pela porcelana uma vez, quando a peça aparece.
5. **Ipê com vento.** Os galhos do banner balançam de leve.
6. **Colocar no carrinho.** A peça pousa na prateleira do carrinho.
7. **Pedido confirmado.** O laço fecha e as flores caem uma vez.

Regras: uma animação de destaque por tela, nada que faça a cliente esperar para comprar e nada de deslizar para o lado no celular. Quem usa o aparelho com movimento reduzido vê tudo parado.

## Etapa 4. Desempenho

Cada etapa só termina se passar nestes limites, no mesmo celular simulado:

- Imagem principal em até 1,2 s.
- Início com até 600 KB. Hoje são 664 KB.
- Nenhuma tela pulando enquanto carrega.
- Rolagem sem quadro perdido, com as animações ligadas.
- 3D aberto em até 1,5 s, e baixado só quando a cliente pedir.

Como chegar: imagens menores no início, fontes só com as letras usadas, animação só de posição e transparência, e tudo parado fora da tela.

No fim: teste em iPhone e Android de verdade, no navegador do Instagram, e compra até o pagamento de teste.

## Ordem

1. Brilho, modelo único e peças do catálogo.
2. Telas com visual antigo.
3. Animações.
4. Medição final e ajustes.

Em cada etapa: exemplo, aprovação, código, testes, GitHub. Publicar só com "pode subir".

## O que depende de outras pessoas

- ⚠️ Janaina: uma foto simples de cada lembrança e acessório.
- ⚠️ Caio: abrir o site no seu celular pelo Instagram quando a etapa 4 chegar.
