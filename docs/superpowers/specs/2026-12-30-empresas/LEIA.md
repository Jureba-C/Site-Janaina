# Página para empresas: exemplo para aprovar

Exemplo fora da loja, de 30/12/2026. A página `/empresas` da loja só muda depois do ok do Caio.

Abrir: com a loja ligada em `http://localhost:4620`, rodar `node docs/superpowers/specs/2026-12-30-empresas/servir.mjs`
e abrir `http://localhost:4650`.

## O que muda

1. **Topo:** a empresa coloca o logo ou escreve o nome, escolhe a cor e vê na garrafa e nas canecas. O logo não sai do aparelho.
   O fundo branco do arquivo some sozinho e a cor principal do logo entra como primeira opção.
2. **Peças e orçamento juntos:** oito peças com a marca da empresa no lugar das canecas com "Vovô", "Mãe" e "Bia".
   Tocar escolhe a peça e ela aparece no orçamento.
3. **Do logo até a entrega:** três quadros com a marca da própria empresa.
4. **Antes de pedir:** cinco respostas, só com o que já está confirmado no site.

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
