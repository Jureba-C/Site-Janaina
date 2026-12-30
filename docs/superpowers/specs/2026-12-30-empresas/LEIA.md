# Página para empresas: exemplo para aprovar

Exemplo fora da loja, de 30/12/2026. A página `/empresas` da loja só muda depois do ok do Caio.

Abrir: com a loja ligada em `http://localhost:4620`, rodar `node docs/superpowers/specs/2026-12-30-empresas/servir.mjs`
e abrir `http://localhost:4650`.

## O que muda

1. **Topo no formato do primeiro banner:** três canecas (duas no celular) giram uma volta e voltam com outra arte: branca, na cor
   da marca e preta, sempre com o logo da empresa. Trocar o logo ou a cor também faz girar. Botão de pausar; com movimento
   reduzido, fica parado. A empresa coloca o logo ou escreve o nome, e o arquivo não sai do aparelho.
   O fundo branco do arquivo some sozinho e a cor principal do logo entra como primeira opção.
2. **Peças e orçamento juntos:** oito peças com a marca da empresa no lugar das canecas com "Vovô", "Mãe" e "Bia".
   Tocar escolhe a peça e ela aparece no orçamento.
3. **Do logo até a entrega:** três quadros com a marca da própria empresa.
4. **Antes de pedir:** cinco respostas, só com o que já está confirmado no site.

5. **Dados para cadastro de fornecedor:** nome empresarial, CNPJ, endereço e e-mail, com botão de copiar.

## Como o giro funciona

`node scripts/estudio/cenas.mjs "^giro_"` (na pasta `server`) grava 36 quadros da caneca lisa girando, com o desfoque do
movimento, em `img/estudio/giro_caneca.webp`, e em `giro_caneca_area.webp` a área que a alça não cobre em cada quadro.
`CanecasQueGiram.tsx` põe a cor e o logo nessa área, coluna por coluna, com a mesma curva da peça (`corposNaTela`).
O tempo do giro é o do banner (1,15 s, com 0,18 s entre uma caneca e outra).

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
