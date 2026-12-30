# Página para empresas: exemplo para aprovar

Exemplo fora da loja, de 30/12/2026. A página `/empresas` da loja só muda depois do ok do Caio.

Abrir: com a loja ligada em `http://localhost:4620`, rodar `node docs/superpowers/specs/2026-12-30-empresas/servir.mjs`
e abrir `http://localhost:4650`.

## O que muda

1. **Topo:** set de estúdio em 3D, com blocos e sombra, e a parede na cor da empresa. Três canecas (duas no celular) giram e
   voltam com outra arte: mosaico, faixa, preta, logo repetido e cor lisa. Ao lado, a garrafa com rótulo. Até a empresa
   escolher uma cor, a parede passa por terracota, âmbar e grafite. Tem botão de pausar; com movimento reduzido, fica parado.
2. **Veja com a sua marca:** logo, nome ou cor. Muda a página inteira na hora, e o arquivo não sai do aparelho.
3. **Por onde começar:** equipe, eventos e clientes. "Colocar no orçamento" marca as peças daquele conjunto.
4. **Escolha as peças e Seu orçamento:** cada peça com uma arte; as escolhidas aparecem com foto no orçamento, que abre o WhatsApp.
5. **Do logo até a entrega:** logo na cor da marca, conversa no celular e caixa aberta com as canecas dentro.
6. **Antes de pedir** e **dados para cadastro de fornecedor**, com botão de copiar.

## Como funciona

- `node scripts/estudio/cenas.mjs "^palco._empresa"` (na pasta `server`) grava o set vazio, em cinza (`palcoD_` no computador,
  `palcoM_` no celular). A página multiplica esse cinza pela cor da parede. Mudou um bloco em `PALCOS`, mudar também
  `LUGARES` em `CenaDaMarca.tsx`, que diz onde cada peça pousa.
- `node scripts/estudio/cenas.mjs "^giro_"` grava os 36 quadros da caneca girando e a área que a alça não cobre.
- `artes.ts` desenha as artes a partir do logo e da cor e as enrola na peça, com a mesma curva de `corposNaTela`.

## Caminhos pensados

- **Marca ao vivo nas peças (escolhido):** usa a geometria 3D que já existe e responde à dúvida da empresa, que é ver a própria marca.
- **Só trocar as fotos e os textos:** mais rápido, mas a página continua igual às outras lojas de brinde.
- **Simulador completo, com arrastar e tamanho:** repete a página do produto e pesa no celular.

## Ao passar para a loja

- Nomes, medidas, preços e peças vêm do catálogo (`paginaEmpresas`), nunca escritos na página.
- `FACES` e `corposNaTela` já existem na loja: reaproveitar, sem cópia.
- Teste para a mensagem do WhatsApp e conferência em todas as larguras.

## Depende da Janaina

Prazo por quantidade, nota fiscal, tabela de valores e se a caneca de cor cheia sai em todas as cores.

## Três caminhos para o topo (`direcoes/`)

As versões anteriores pareciam colagem de peças 3D. Aqui a cena é fotografada no Blender (Cycles), com os mesmos modelos 3D da loja:
A, mesa de trabalho (`mesa`); B, vitrine de estúdio (`sol`); C, produção em quantidade (`fila`). Ver em `http://localhost:4650/direcoes/`
(com a loja na porta 4620 e `node servir.mjs`). O Caio escolheu a B em cor mais neutra (30/12/2026):
a página mostra `cinza` e `areia`. As fotos A, B laranja e C saíram da pasta; `foto.py` ainda refaz todas.

Refazer uma foto, com `PASTA` sendo uma pasta temporária:

1. `node --no-warnings exportar.mjs PASTA` grava as peças e as artes.
2. `blender -b --factory-startup -P foto.py -- PASTA mesa 2000 96` grava `PASTA/mesa.png` em uns 15 segundos.

Fazer **uma foto por vez**: três juntas estouram a memória da placa de vídeo. Limite atual: o logo está gravado na foto, ainda não troca pelo da empresa.
