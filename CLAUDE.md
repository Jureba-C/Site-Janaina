# Site da Janaina — leia antes de qualquer pedido

@REGRAS.md

Antes de qualquer mudança no código: ler `REGRAS.md` (acima) e a fase atual
do `PLANO.md`. O site vende **canecas**.

Loja online feita pelo **Caio** para a cliente **Janaina**. A base é uma cópia
do site da **Adriana Melo Acessórios** (repositório de referência
`Jureba-C/Adriana-Melo-Acessorios`, branch `main`), com **o mesmo
funcionamento**: vitrine, carrinho, frete real, pagamento, acompanhar pedido,
conta da cliente e painel administrativo. A identidade já é a da Arte Canecas
(@arte.canecasbsb); só domínio, logo em arquivo e fotos em
alta resolução esperam a Janaina (ver `server/docs/PEDIDO-DA-CLIENTE.md`).

## Regras de trabalho (obrigatórias)

1. **Zero comentários no código** (JS, HTML, CSS, `.env.example`,
   `.gitignore`). O teste `test/sem-comentarios.test.js` falha se aparecer um.
   Explicação vai para os `.md`, nunca para o código.
2. **Zero erro**: antes de entregar, rodar `cd server && npm run verificar`
   (verificador de comentários + testes) e `npm run conferir` (navegador),
   e só dizer que está pronto se os dois passarem. Relatar com honestidade.
3. **Mostrar antes de publicar**: deixar `cd server && npm run ao-vivo`
   rodando (`http://localhost:3000`) para o Caio acompanhar. Conferir celular (390 e 360 px),
   tablet (768 px) e computador (1440 e 1920 px), e também com movimento
   reduzido (as animações de entrada escondem seções em capturas comuns).
4. **Nunca publicar sem permissão**: nada de push na `main`, deploy, mudar
   variável na hospedagem ou rodar coisa em produção sem o Caio dizer "pode
   subir/publicar".
5. **Nunca pedir nem colar segredos no chat** (tokens do Mercado Pago, Melhor
   Envio, SMTP, WhatsApp). O Caio cola direto na hospedagem/`.env`.
6. Respostas em **português (Brasil)**, curtas e diretas, sem jargão. Marcar
   com ⚠️ só o que depende do Caio ou da cliente.
7. Perguntar quando a decisão for de gosto/estética ou tiver custo; decidir
   sozinho o que é técnico.
8. Seguir o jeito do código ao redor: nomes em português nos arquivos novos,
   CommonJS no servidor. As páginas da loja (início, categoria, busca,
   produto e carrinho) são React + TypeScript em `server/loja/` (Vite, com
   renderização no servidor); as demais páginas são scripts sem módulo, sem
   framework.

## Comandos

```bash
cd server
npm install            # Node 22.13 ou mais novo (usa node:sqlite)
npm run ao-vivo        # site em http://localhost:3000, recarrega sozinho a cada mudança
npm run dev            # servidor + site em http://localhost:3333
npm run conferir       # navegador de verdade em 5 telas, com o painel por dentro; capturas em .conferencia/
npm run conferir -- painel   # só o painel, com pedidos fictícios (test/apoio/painel-de-exemplo.js)
npm test               # testes (node:test)
npm run sem-comentarios
npm run verificar      # sem comentários + testes — rodar depois de toda mudança
npm run comparar-3d    # prévia × 3D de todos os produtos, frente e verso
npm run aplicar-marca -- marca-nova.json [--simular]
npm run construir      # recompila a loja React (js/loja/ e loja-ssr/) — o ao-vivo faz sozinho
node scripts/gerar-logo.js   # img/logo.svg (texto em curvas)
node scripts/gerar-marca.js  # favicon, ícone do celular, logo PNG, og-loja.jpg e logo dos e-mails
```

`js/loja/` e `loja-ssr/` são gerados pelo `npm run construir` e **vão no
commit** (a hospedagem não roda o Vite).

Para rodar local, copie `server/.env.example` para `server/.env` e troque
`NODE_ENV=production` por `development`. Sem tokens o site abre normalmente;
só frete, pagamento e e-mail ficam desligados (o servidor avisa no terminal).

## Trocar a marca

Dados de identidade em **`server/marca.json`**. Já preenchidos: nome (Arte
Canecas), responsável, e-mail, Instagram, WhatsApp, nome na fatura, CNPJ e
endereço (também na retirada: `js/situacao-do-pedido.js`, `politica.html` e o
endereço para o Google no `server.js`). Ainda com marcador: `dominio`
(`nomedaloja.com.br`). Para trocar: copiar `marca.json`,
preencher e rodar `npm run aplicar-marca -- marca-nova.json --simular`, depois
sem `--simular`. O teste `test/marca.test.js` garante que cada marcador existe
e que nenhum dado da Adriana voltou.

## Imagens provisórias (trocar pelas reais)

| Arquivo | Como trocar |
|---|---|
| `img/logo.svg` | logo provisório montado por `scripts/gerar-logo.js`; com o arquivo real, salvar como `img/logo.svg` e rodar `node scripts/gerar-marca.js` (gera favicon, ícone do celular, `logo-loja.png`, `og-loja.jpg` e o logo dos e-mails) |
| `img/provisorias/*` | fotos tiradas do Instagram/catálogos; trocar pelas originais. Fotos de produto entram pelo **painel** (aba Produtos) |
| banner que troca sozinho no topo da home (5 slides: foto, título, frase e botão) | textos em `TIPOS_DO_TOPO` (`server/lib/loja-dados.js`); peças e lugar de cada uma em `server/lib/cenas-do-banner.js` (`[centro, tamanho, mais à frente ou atrás]`; peça sem `larga` só aparece no celular). Parede e peças são **camadas separadas**: a parede vazia, com as flores, é `paredeD_*` (computador) e `paredeC_*` (celular), e as peças são as mesmas `mini-*`/`larga-*` da loja. Mudou uma posição ou peça, não precisa gerar nada; mudou a parede ou a flor, rodar `node scripts/prateleira/gerar.js paredeD_rosa paredeC_rosa ...` com nome novo, porque o aparelho da cliente guarda a imagem antiga por até 30 dias. Visual em `loja/src/componentes/BannerDoTopo.tsx`. Na troca a prateleira fica parada: a cor da parede e a flor mudam aos poucos (`banner-cor`), as peças deslizam em grupo com a sombra (`banner-parte` e, 0,14 s depois, `banner-chega`, com a mesma curva e o mesmo tempo: atraso diferente por peça faz uma bater na outra; `--percurso` é maior no celular para a sombra da última peça sair inteira da tela) e o texto novo assenta por último (`banner-assenta`), em `loja.css`. Do último para o primeiro continua para a frente. Tudo termina antes de `banner-cor` (1,6 s), que encerra a troca. No computador (a partir de 1100 px) a faixa é mais baixa que a cena: a parede aparece cortada em cima e as peças encolhem juntas (`scale` em `.banner-pecas`, apoiado na linha da madeira). Cor do título, da frase e do traço de cada banner: `--tinta-do-banner` e `--flor-do-banner` em `.banner-slide[data-cor=…]`; o botão fica dentro do campo do nome, e `--botao` é a largura dele em cada tela. A aba "Fotos do topo" saiu do painel |

## Cara nova (pasta `~/Códigos/Janaina - Cara Nova`)

Nesta pasta a loja (início, `/empresas`, categoria, busca, produto e carrinho) e as telas da cliente (entrar, conta, pedidos,
pagamento, avisos e regras), o painel, os e-mails e a imagem do link já usam o visual novo. Quando a tabela abaixo falar de fita, flores, plaquinha, prateleira das
abas, `Desfile.tsx`, `estado/prateleira.ts` ou paredes rosa na loja, vale este quadro:

| Assunto | Onde |
|---|---|
| Banner do topo (3 cenas ligadas) | textos em `TIPOS_DO_TOPO` (`server/lib/loja-dados.js`). Os três banners são **um filme só, de 15 segundos, que se repete**, e cada um tem o seu movimento: na marca as canecas giram e trocam de arte; nos nomes as canecas ficam paradas e **a câmera** passa em volta delas, com o foco indo de um nome para o outro; no kit a caixa desce fechada, pousa, a tampa vai para trás dela e as peças sobem de dentro e pousam na frente. Na passagem, um conjunto sai pela direita enquanto o outro desce. Arquivos em `img/estudio/`: `animaD_historia.mp4` (computador), `animaM_historia.mp4` (celular) e a foto parada de cada banner (`animaD_grafite`, `_terra`, `_ambar` e as `animaM_*`). O roteiro é `HISTORIA` em `scripts/estudio/cenas.mjs`: cada peça tem o começo e os passos `[quando, duração, para onde vai]` (`vira` gira, `qual` troca a arte no meio do giro, `y` é a altura); `cameraD` e `cameraM` são os passos da câmera (`giro` e `sobe` em volta do ponto `x`, `perto` aproxima, `lente` é o desfoque e `foco` a peça nítida). A peça precisa caber na caixa no tamanho real (hoje a caneca tem metade da escala da caixa). No fim tudo precisa estar como no segundo 0. Gravar: `node scripts/estudio/cenas.mjs "^anima"` (uns 4 minutos, precisa do ffmpeg); ver só alguns instantes: `AMOSTRA=0,1.5,3 PASTA=/tmp/x` antes do comando. Regravou com o mesmo nome: aumentar `VERSAO_DAS_FOTOS`. Em `BannerDoTopo.tsx`, o texto acompanha o relógio do filme; mudou o roteiro, conferir `TROCAS` (quando o texto muda), `ENTRADAS` (de onde o filme começa quando a cliente escolhe um banner) e `DESCANSOS` (onde ele espera com o mouse em cima ou depois de uma escolha). A foto aparece na hora e o filme entra por cima depois que a página abre; com movimento reduzido, economia de dados ou internet lenta (2G, 3G fraco ou página que leva mais de 8 s) ficam só as fotos. O filme não passa pelo `sw.js`. O botão do nome abre a caneca amarela com a estampa Sol, a mesma da foto |
| Capa do produto (estampa, nome de exemplo e letra) | `CAPAS` em `lib/catalogo.js`; no painel, Produtos → Detalhes → Estampas → "Capa do produto" (`config.capa`). A mesma escolha vale na lista, na página do produto e no 3D, porque tudo sai de `escolhasPadrao` (`js/regras-produto.js`). O nome de exemplo só aparece na prévia, nunca no pedido. `test/capa-igual-ao-produto.test.js` confere os 77 |
| Estampas prontas (mosaico, ladrilho, listras, corações, sol, faixas, ondas, corrida, Brasília) | desenhos e formatos em `lib/estampas-prontas.js` (caneca, `-garrafa`, `-plana`); entram no banco uma vez só (`semearEstampasProntas`), então a que a Janaina apagar não volta. `fundo` é a cor lisa que vai atrás do nome (etiqueta `placa` em `Previa.tsx`) e é ela que decide se a letra sai clara ou escura. As imagens já vão prontas em `lib/estampas-prontas/` (`node scripts/gerar-estampas-prontas.js`), para o site não abrir com capas brancas enquanto desenha. Mudou um desenho depois de semeado: subir a nova pelo painel ou criar com id novo |
| Endereço das fotos das peças e das cenas | sempre por `enderecoDaFoto` (`js/pecas-3d.js`), com `?v=`. **Refez alguma foto: aumentar `VERSAO_DAS_FOTOS`**, senão o aparelho da cliente continua com a antiga por até 30 dias |
| Sombra do vidro | `sombraDeVidro` em `loja/src/modelo/pecas.ts`: o vidro deixa passar parte da luz, no estúdio e no 3D ao vivo |
| Animações da página inicial ao rolar | `loja/src/estado/rolagem-da-home.ts` (GSAP, baixado só depois que a página abre): `animarPagina` cuida do banner, das peças que pousam, da fileira de canecas e do ipê. Com movimento reduzido ou tela com menos de 560 px de altura nada disso roda e tudo aparece parado e completo |
| Botões, abas, cartões e escolhas | fim de `loja.css`: o botão afunda e volta ao tocar, com a onda saindo do dedo (`ondaNoToque` em `efeitos.ts`, ligada em `iniciar.tsx`); a aba escolhida dá um pulinho e os produtos novos chegam em sequência (`.chegando`); no computador a peça do cartão se levanta com o mouse. O movimento dos cartões fica nos filhos de `.peca3d`, porque o GSAP usa o `transform` da própria `.peca3d` |
| Três passos | `loja/src/componentes/TresPassos.tsx`, visual em `.passos*`. Anda sozinho por tempo (`TEMPOS`), só quando está à vista, uma vez, e volta ao primeiro passo; tocar num passo ou numa estampa para a história. As canecas são `COMBINACOES` (cor da alça + estampa) em `lib/loja-dados.js`, só as que existem à venda, e o botão leva a escolhida para o produto (`?cor=` e `?estampa=`) |
| Caneca que acompanha a personalização (abaixo de 1100 px) | é a própria foto do topo: `.galeria-palco.acompanha` fica presa e encolhe com a rolagem (`useCanecaQueAcompanha` em `Produto.tsx`, que calcula `--encolhe`, `--visivel` e `--faixa-real`). Os passos se prendem logo abaixo dela e tudo se solta no fim da personalização (classe `foi`). Com até 520 px de altura (celular deitado, teclado aberto em tela baixa) volta o quadrinho no canto (`MiniPrevia`). Peça alta que encosta no topo da foto leva `.mais-alta`. Campo focado pelo teclado nunca fica atrás dos passos (`mostrarCampo`) |
| Cartões de empresas da página inicial | `PEDIDOS` em `Inicio.tsx`, com as fotos `img/empresas/ocasiao-*` da página para empresas |
| Caixa de envio, caneca da fileira e mosaico do Instagram | `remessa_*` e `fileira_marca` em `img/estudio/`, por `node scripts/estudio/cenas.mjs "^(remessa_|fileira_)"`; `mosaico_marca` é a estampa pronta Mosaico em imagem fixa, para não sumir se ela for apagada no painel |
| Página para empresas | `loja/src/paginas/Empresas.tsx` (textos, ocasiões e orçamento pelo WhatsApp) e `loja/src/componentes/empresas/`. As 8 peças são `PECAS_PARA_EMPRESAS` em `lib/loja-dados.js` (id do catálogo e foto): nome, medida e preço vêm do catálogo, e a que ficar esgotada, oculta ou fora da categoria Empresas some sozinha, junto com a ocasião que a usa. Na estante "Veja com a sua marca" (`Vitrine.tsx`) a cliente põe o logo, o nome ou uma das seis cores e a foto muda no aparelho dela (`revelador.ts`, WebGL 2); até lá aparece a foto pronta (`vitrine-marca`). Títulos maiores e faixa verde do pedido são exceções aprovadas só nesta página. Como refazer as fotos: `docs/superpowers/specs/2026-12-30-empresas/LEIA.md` |
| Letra dos títulos | `css/fonts/archivo-titulos.woff2`, só com pesos 700 a 800 e larguras 100% a 112,5%; outro peso exige refazer (`server/docs/DESEMPENHO.md`) |
| Cores, letras e cantos | variáveis e última parte de `loja/src/estilos/loja.css`; Archivo nos títulos e Figtree nos textos |
| Fotos das peças | estúdio em `server/scripts/estudio/` (`estudio.html` é a luz, `cenas.mjs` grava). Mudou o modelo de uma peça: `node scripts/estudio/cenas.mjs "(larga|verso)-torre"` e depois `node scripts/prateleira/borradas.js` e aumentar `VERSAO_DAS_FOTOS`. Nesta pasta não usar mais `scripts/prateleira/gerar.js` para peças: ele volta a luz antiga |
| Centro da peça | o corpo fica no meio e a alça sobra para a direita (`noCentro` em `Peca3d.tsx`, `eixoDaPeca` em `modelo/formas.ts`); se a alça não couber, a peça diminui. Medidas em `modelo/caixas.json`, conferidas por `test/centro-das-pecas.test.js` |
| Luz do 3D ao vivo | `Previa3D.tsx`, com os mesmos valores de `estudio.html`; a sombra do chão é `sombraMacia` |
| Brilho da louça por cima da estampa | uma imagem só, `img/prateleira/brilho-caneca.webp`, feita por `node scripts/estudio/brilho.mjs` a partir de `larga-caneca-preta.webp`; vale para as peças de `COM_BRILHO` (`Peca3d.tsx`). A prévia (`Brilho`) e o 3D (`criarBrilho` em `Previa3D.tsx`) usam a mesma imagem e a mesma força (0,26, também em `.peca-brilho`): mudou uma, mudar a outra e rodar `npm run comparar-3d`, que aceita 1 px de deslocamento |
| Barra de comprar | `.comprar` em `Produto.tsx`, visual no fim de `loja.css`: contador cinza com botões brancos e botão laranja com "Adicionar" e o preço no Pix. O texto encurta pela largura do próprio botão (`@container`). O valor no cartão fica só no preço de cima e no carrinho |
| Passos numerados e aviso de peça sem nome | `.passo-marca` (número, atual em preto, sinal no já visto) e `.sem-nome` em `Produto.tsx`; o aviso leva ao campo do nome e não impede a compra |
| Etiquetas dos cartões | preta só em "Mais pedida", "Novidade" (`SELOS_FORTES` em `CartaoProduto.tsx`), "Últimas peças" e "Esgotado"; as outras ("19 estampas", "11 cores") vão como texto junto da medida |
| Botão do WhatsApp no celular | some também no topo da página (`data-no-topo`, em `Rolagem.tsx`) |
| Telas da cliente (HTML + `css/cliente.css`) | cores e letras são variáveis no começo de `.cliente`; valem só ali, porque `css/style.css` também é do painel. Todas usam as paredes `_cinza`, cartão branco no lugar da plaquinha e a frase grande em Archivo. O lugar de cada peça continua no `--xm`/`--ym` do palco |
| Canecas dos avisos (404, sem internet, pagamento, senha…) | `recado_*` em `img/estudio/`, lista em `SOLTAS` de `scripts/estudio/cenas.mjs`: `node scripts/estudio/cenas.mjs "^recado_"`. Mosaico: 404 e sem pedidos; laranja: 429, manutenção e sem internet; sol: pagamento em análise e avaliar; azul: senha nova e perfil (com o nome dela); verde: segurança; preta (`fileira_marca`): pagamento recusado |
| Entrar e criar conta | `.painel` com o mosaico da marca (`mosaico_marca`) e o convite num cartão branco; no celular o mosaico vira uma faixa em cima. Continua sem canecas |
| Trocas e prazos | quatro respostas curtas em `.respostas` (`politica.html`) e o texto completo em partes que abrem com um toque (`js/politica.js`: abre a parte do endereço, como `#fotos`, e deixa todas abertas a partir de 1024 px) |
| Imagem do link | `lib/cartao-do-link.js`: estúdio cinza (`salao_cinza`), logo preto, título em Archivo à esquerda e a peça à direita com a estampa e o nome da capa. Foto do painel entra reta, na metade direita. As letras das imagens são `lib/fontes/archivo-760.ttf` e `figtree-500.ttf` (versões fixas de `css/fonts/`). Mudou o desenho: aumentar `VERSAO`; a da loja sai por `node scripts/gerar-marca.js` |
| E-mails | cores em `CORES` e `ESCURO` (`lib/email.js`): botão preto, laranja só nos links, sem flores nem emoji nos títulos. Faixa do logo por `scripts/logo-email.js` |
| Painel | variáveis no começo de `css/admin-painel.css`: preto na ação principal, laranja nas ações menores. Em Ajustes, o bloco cinza é o que a cliente vê e o preto é o que só a Janaina vê |
| Objetos 3D do painel | cores em `TOM` (`scripts/prateleira/objetos-do-painel.js`); gerar com `node scripts/estudio/cenas.mjs "^painel-"` e aumentar o `?v=` em `admin.html` e `js/admin-ajustes.js` |
| Identidade (vale para tela nova) | fundo só branco, cinza de estúdio, grafite, laranja ou âmbar; mosaico no máximo uma vez por tela. Botão preto é a ação, branco com borda é a segunda, laranja só em "Adicionar" e verde só no WhatsApp. Títulos em Archivo 740, à esquerda, em três tamanhos: `--titulo-pagina`, `--titulo-secao` e `--titulo-cartao`. Textos em 13, 14, 15, 17 ou 20 px; 12 px ou menos só em etiqueta e 16 px nos campos |
| Categorias da página inicial | seis quadrinhos separados, com o nome embaixo e o traço laranja na escolhida (`.tipos` em `loja.css`); título e campo do nome na mesma linha (`.vitrine-topo`), em qualquer largura |
| Aviso de cookies | um só no site: `AvisoCookies.tsx` na loja e `js/cookie-consent.js` nas outras telas, com o mesmo texto e a mesma classe (`.aviso-cookies`). Aparece depois do primeiro toque ou rolagem e, no celular, fica acima da barra de comprar |
| Ordem da página inicial | banner, Mais pedidas, três passos, "De 10 em diante", presente, avaliações, Ipês e Instagram. No presente, as peças mostram o nome da ocasião (`exemplo` em `lib/presentes.js`) até a cliente escrever o dela |
| Paredes | `cartao`, `palco`, `trio`, `salao` e `muralM` com `_cinza` em `img/prateleira/`; imagem nova sempre com nome novo |

Os geradores e as imagens do visual antigo continuam no projeto até o Caio aprovar a troca.

## Onde mexer em cada assunto

| Assunto | Onde |
|---|---|
| Produtos, categorias (tipo e ocasião), selos | `lib/catalogo.js` e painel (Produtos) |
| Variações, adicionais, faixas de quantidade, personalização por produto | painel → Produtos → abrir o produto → Detalhes (`js/admin-loja.js`); regras em `js/regras-produto.js` (servidor e loja) |
| Moldes da prévia e arte | `loja/src/componentes/Previa.tsx` (SVG, também usado no arquivo de produção); na loja a arte vai na peça 3D por `Peca3d.tsx` |
| Cor nova cadastrada no painel | o 3D sai no tom exato sozinho: `pecaEm3d` devolve `familia-base~rrggbb`, o servidor pinta as imagens `base`/`breu` em `lib/cor-exata.js` e o 3D ao vivo recebe a cor em `montarPeca`; tons do catálogo continuam com imagem própria (`TONS` em `js/pecas-3d.js`) |
| Imagem do link (WhatsApp, Instagram) | `lib/cartao-do-link.js`: cartão 1200 × 630 com a parede, a plaquinha com o logo e o nome do produto, e a peça 3D na prateleira. Produto com foto no painel usa a foto numa polaroid; sem foto e sem 3D, o desenho do estúdio; acessório sem nenhum dos dois, só a plaquinha no centro. Rotas `/img/cartao/:id.jpg` e `/img/cartao/:categoria/:id.jpg`, com `?v=` que muda sozinho quando muda nome, foto ou cor; mudou o desenho do cartão, aumentar `VERSAO`. A da loja é `img/og-loja.jpg` (`cartaoDaLoja`), gerada por `node scripts/gerar-marca.js` |
| Miniatura dos e-mails | `/img/link/:id.jpg` monta a peça 3D na parede rosa (`lib/imagem-do-link.js`); os parâmetros da URL são as variações escolhidas |
| Peças 3D de lembranças e acessórios (espelho, potinho, quebra-cabeça, mousepad, toalhinha, máscara, polaroid, coador, cesta, caixas…) | modelos em `scripts/prateleira/lembrancas.js`, usados só pelo gerador para não pesar no celular (sem "Ver em 3D"). Que peça cada produto usa: `formato` no `lib/catalogo.js` e `FORMATOS` em `js/pecas-3d.js`; onde a arte encosta: `FACES` em `Peca3d.tsx`; proporção da área da arte: `AREA_DO_FORMATO` em `js/regras-produto.js`. Produto plano criado no painel continua no desenho do estúdio (`CAIXAS_PLANAS` em `Previa.tsx`) |
| Formato 3D de cada peça | **um modelo só** para a imagem da prévia e para o "Ver em 3D": contorno e faixa de impressão em `loja/src/modelo/formas.ts`, peça montada e materiais em `loja/src/modelo/pecas.ts`. Mudou um dos dois: `node scripts/prateleira/gerar.js larga-<peça> verso-<peça>` e `npm run comparar-3d -- <id>` (fotografa a prévia e o 3D, acusa diferença; capturas em `.conferencia/comparar-3d/`). Que peça cada produto usa: `formato` em `lib/catalogo.js` e `FORMATOS` em `js/pecas-3d.js` |
| Arquivo para Corel/Illustrator | `lib/producao.js` (gabaritos em mm) e `lib/texto-em-curvas.js` (fontes em `lib/fontes/`) |
| Peso e caixa para o frete | painel → produto; cálculo em `lib/empacotamento.js` |
| Retirada grátis | `OPCAO_RETIRADA` e `LOCAL_DE_RETIRADA` no `server.js` |
| Pix com desconto e parcelas | `js/pricing.js` → `PAYMENT_RULES` |
| Regra Pix × cupom, guias de impressão por categoria | painel → Produtos (`regraDeDesconto`, `categoriasComGabarito` em `lib/db.js`) |
| Cor do texto, letras, resolução mínima, conferência obrigatória, combinação sem estoque | `js/regras-produto.js` (ver `server/docs/ESTUDIO-E-PEDIDO.md`); telas em `loja/src/componentes/Conferencia.tsx` |
| Sinais que as letras não imprimem (emoji) e texto dentro da margem de segurança | `sinaisQueNaoImprimem` em `js/regras-produto.js`; `larguraDoTexto` em `Arte` (`Previa.tsx`), a mesma conta da prévia, do 3D e do arquivo de produção; `test/texto-na-peca.test.js` |
| Descrição de fábrica do produto (frases do catálogo dela) | `DESCRICOES` em `lib/catalogo.js`; o que ela escrever no painel vence |
| Prazo de produção | painel → Produtos (campo "Prazo de produção") |
| Cupom de boas-vindas | `WELCOME_COUPON_CODE = "BEMVINDA10"` no `server.js` |
| Cores e fontes | `loja/src/estilos/loja.css` (loja), `css/cliente.css` (conta, pedidos, pagamento e avisos), `css/style.css` (peças comuns: aviso de cookies, telas de erro, botão do Google), `CORES` em `lib/email.js` |
| Telas da cliente fora da loja (entrar, pedidos, acompanhar, avaliar, Pix, pago, recusado, senha, regras, 404, 429) | HTML de cada página + `css/cliente.css` (tudo dentro de `body.cliente`) + `js/telas-da-cliente.js` (lugar da peça na cena, nome na caneca, continuar pagamento, agradecimento). A frase de cada situação do pedido e as etapas: `js/situacao-do-pedido.js`. Desenho aprovado em `docs/superpowers/specs/2026-12-22-telas-da-cliente/`. A resposta em palavras vem primeiro; a cena só acompanha. As telas de um recado só (sem internet, 404, 429, sem pedidos, avaliar, senha, pago, recusado, pendente, Pix vencido) usam `.salao.parede`: no celular e no tablet em pé, uma parede inteira (`muralM_*`) com a caneca na prateleira, o texto ou a placa embaixo e o rodapé no fim da tela. O lugar da peça sai do mesmo `--xm`/`--ym` do palco. O `conferir` acusa rodapé solto no meio da tela |
| Sacola vazia, busca ou filtro sem resultado e favoritos vazios | `Vazio` em `loja/src/componentes/Peca3d.tsx` (`estreito` na sacola), visual em `.vazio*` (`loja.css`); mesmas paredes `muralM_*` e `salao_*`. A tela de manutenção (`manutencao.html`) usa `css/cliente.css`; em manutenção o servidor libera só `/css/` e `/img/` |
| Entrar, criar conta, esqueci a senha e código (`conta.html`) | cartão com painel marrom e flores 3D (cerejeira e laranjeira), no formato da loja da Adriana, **sem canecas** (pedido do Caio em 2026-12-23); paredes `entradaD_barro` (computador) e `entradaM_barro` (celular), feitas por `node scripts/prateleira/gerar.js entradaD_barro entradaM_barro`; pétalas em `.caindo`: `.painel`, `.convites` e `.ficha` no fim de `css/cliente.css`; no computador o painel troca de lado, no celular fica em cima com as abas |
| Imagem 3D da peça de um pedido (painel e telas da cliente) | `<peca-do-pedido>` em `js/peca-do-pedido.js`; com `solta` ela fica sem parede, para pôr em cima de outra cena. Na lista de Meus pedidos há uma miniatura por item (até 4); na página do pedido, até 5 peças lado a lado (`pecasNoSalao` em `js/telas-da-cliente.js`, paredes `salao_*` e, no celular com mais de um item, `trio_*`). O tamanho das canecas e a altura da cena em todas as telas da cliente ficam no fim de `css/cliente.css` (`scale` em `.quadro .peca` e `margin-top` em `.quadro`). A imagem vem de `/api/orders/:ref/itens/:n/cena.html` (só a dona), `/api/avaliar/...` (com o código do link) ou da rota do painel, todas por `mandarCenaDoItem` no `server.js` |
| Textos da home | `loja/src/paginas/Inicio.tsx` |
| Abas de "Mais pedidas" (pecinhas 3D numa prateleira) | `PECA_DA_ABA` em `loja/src/paginas/Inicio.tsx` diz que peça fica em cada aba (usa as `fita-*`), o tamanho dela e onde ficam o meio e a base da peça dentro da imagem (fração da largura e da altura; a imagem tem a sombra de um lado, então o meio nunca é 0,5); aba nova em `ABAS_POR_TIPO` precisa da sua linha. `nome` é o que aparece escrito na peça. A aba escolhida é uma etiqueta de papel pendurada na tábua por dois cordões (`.aba-etiqueta`), e a peça dela cresce. Visual em `.abas*` (`loja.css`); a madeira é `img/tabua.webp`, um pedaço da `paredeD_rosa` |
| Realce ao tocar no celular | desligado com `-webkit-tap-highlight-color` em `loja.css` e `css/style.css` (o Chrome do Android pinta azul por cima do que é tocado); no lugar, o item tocado clareia (`:active`). Segurar o dedo em botão não seleciona o texto (`user-select`), e a seleção de texto é rosa, não azul. Quem está com a versão antiga aberta recebe a nova por `conferirVersao` (`js/rede.js`). O contorno de quem usa teclado (`:focus-visible`) continua |
| Ipês Brasília na home | `.faixa-ipes` em `Inicio.tsx`: parede azul de ponta a ponta com borda de papel; `paredeD_azul` no computador e `muralM_azul` até 759 px |
| Casamentos, empresas e Instagram na home | `PEDIDOS` e `.instagram` em `Inicio.tsx`: paredes de ponta a ponta com borda de papel em cima e embaixo (`.pedidos`, `.pedido`; lado a lado a partir de 960 px) e o Instagram numa plaquinha com pregos e galhos de cerejeira (`.insta-placa`) |
| Cartão do mimo e rodapé | `Novidades.tsx` (envelope `img/painel/novidades.webp`) e `Rodape.tsx`; o cartão fica metade no papel, metade no marrom. O ramo da rolagem some quando o rodapé aparece (`data-rodape` em `Rolagem.tsx`) |
| "Do seu jeito, em três passos" na home | `TresPassos` em `loja/src/paginas/Inicio.tsx`, visual em `.como*` (`loja.css`). O nome da caneca e da foto na conversa é o que a cliente digitou (`useNome`). O celular é `img/painel/conferencia.webp` (`conferencia` em `objetos-do-painel.js`, `node scripts/prateleira/gerar.js painel-conferencia`); mudou o formato dele, conferir o lugar da foto e da resposta em `.como-foto` e `.como-resposta`. No computador a cena diminui com a altura da janela (`--largura-da-cena`) para o título e os textos caberem juntos; o `conferir` acusa se passar da tela |
| Ordem da página do produto (foto, preço, tamanho; depois os passos Estampa, Nome, Arte, Letra e Alça ou Cor, um por vez; recado, conferir, quantidade e comprar, `Avisos`, frete e, no fim, `.mais-da-peca`) | `Personalizar` e `Produto` em `loja/src/paginas/Produto.tsx`. Os passos são a lista `passos` e só aparecem os que a peça aceita; `abrir` leva as abas para logo abaixo da caneca que acompanha. A cor vai para o último passo só quando a peça tem estampa pronta (`noPasso`); sem estampa, continua abaixo do preço. O nome da estampa e a lista de coleções dividem a linha (`.colecao`): o `conferir` acusa se um encostar no outro, se a personalização começar depois de 900 px no celular ou se escolher a arte fizer a tela pular |
| O que a cliente digita ou marca antes de o React assumir a página | `loja/src/estado/digitado-antes.ts`, chamado em `iniciar.tsx`: guarda e devolve pelo caminho normal, senão o React apaga. O passo e a estampa tocados cedo também são refeitos. Quem sai da página antes disso leva o nome e a cor da alça do banner por `levarNome` e `levarCor` (`js/rede.js`). O `conferir` testa os dois com o carregamento atrasado |
| Peça 3D em qualquer lugar (banner, cartão, produto, carrinho, busca) | `loja/src/componentes/Peca3d.tsx`: `Peca`, `PecaDoProduto`, `CenaPequena`, `CENAS` (medidas de cada parede), `FACES` (onde a arte encosta nas peças planas; nas redondas a conta sai de `modelo/formas.ts`); qual imagem usar em cada produto e cor: `js/pecas-3d.js` |
| Abas da vitrine da home (Mais pedidas mistura os tipos) | `ABAS_POR_TIPO` e `vitrines()` em `lib/loja-dados.js` |
| Bolinhas de cor no cartão | `coresDoProduto()` em `lib/loja-dados.js` (grupo de variação `cor` com `hex`) |
| Nome da cliente em toda a loja (cartões, banner, prateleira, produto) | `loja/src/estado/nome.ts` (fica só no aparelho) e `CampoNome.tsx`; limite em `LIMITE_DO_NOME` (`js/regras-produto.js`) |
| Fita que passa entre o banner e os produtos | `loja/src/componentes/Desfile.tsx` (`FILA`: peça e nome; `FRASES`: frase e a categoria que ela abre; a página de ocasião começa pelas peças de `OCASIOES` em `lib/presentes.js`), visual em `.desfile*` (`loja.css`). O papel, a florzinha e as pétalas seguem a parede do banner que está à mostra (`data-parede` no `.banner`): há uma folha por cor (`PAPEIS` e `.papel-*`), e a nova aparece aos poucos por cima da antiga, porque pintar a cor quadro a quadro pesa no celular. Dos dois lados da plaquinha "Escolha a sua" há um raminho 3D da mesma flor (`galho_*`, `.desfile-galhos`; `node scripts/prateleira/gerar.js galho_rosa ...`). No cordão, entre as peças, vai uma flor 3D da mesma planta (`flor_*`, `.desfile-flores`). Cor de parede nova no banner precisa da sua folha, do seu raminho e da sua flor. Peça nova na fita: `node scripts/prateleira/gerar.js fita-<peca>` (faz a imagem pequena a partir da `mini-*`) |
| Presente guiado: o que aparece em cada ocasião | `lib/presentes.js` (ocasião → peças e produtos); visual em `PresenteGuiado.tsx`, lugar do nome em `LUGARES`, animação em `estado/prateleira.ts` (saída das peças, nome que se escreve, queda com quique e faísca, pétalas `.pr-petala`; nada disso com movimento reduzido) |
| Imagens 3D das peças e das paredes | `scripts/prateleira/cena.html` (parede, luz e acabamento; as peças vêm de `loja/src/modelo/pecas.ts`) e `node scripts/prateleira/gerar.js [larga-chopp ...]`, que grava em `img/prateleira/`: `larga-*` e `mini-*` (peça grande e pequena), `verso-*` (alça do outro lado), `estreita-*` (presente guiado até 899 px) e as paredes (`paredeD_*`, `paredeC_*`, `palco_*`, `cartao_*`, `presente_*`, `trio_*`, `pedidoD_*`, `pedidoM_*`, `salao_*` e `mostra_*`, estas duas das telas da cliente) |
| Flores das cenas (uma para cada tema) | `scripts/prateleira/cena.html`: `CANTEIRO` diz qual flor vai em cada parede (rosa: primavera no banner e ipê amarelo nos produtos; creme: laranjeira; sálvia: cerejeira; azul: ipê amarelo; caramelo: rosas; presente guiado: rosas e ipê) e `criar` tem o modelo, as cores e as folhas de cada planta. O material delas (`viva`) fica com `envMapIntensity: 0`: o reflexo do estúdio, feito para a louça, estoura a luz das pétalas. Mudou: gerar de novo as paredes, os banners e as `estreita-*` |
| Internet lenta ou sem internet | `js/rede.js` (aviso no topo, pede de novo imagem e estilo que falharam, liga o `sw.js`), `sw.js` (guarda no aparelho só páginas da loja, imagens, estilos e programas; nunca conta, pedido, pagamento ou painel), `sem-internet.html` (diz "O site não respondeu" quando a internet dela funciona; mudou a tela, trocar o número de `BASE` no `sw.js`) e as peças borradas em `loja/src/modelo/borradas.json`. Ver "Internet ruim" em `server/docs/DESEMPENHO.md` |
| Objetos 3D do painel, em Ajustes da loja e na tela "Mais" do celular (caminhão, sino, estrela, cupom…) | modelos em `scripts/prateleira/objetos-do-painel.js` (usa os materiais de `modelo/pecas.ts` e a luz de `cena.html`); mudou um: `node scripts/prateleira/gerar.js painel-prazo`, que grava em `img/painel/`. Nome, parede e situação de cada um: `SALAS` e `SITUACOES` em `js/admin-ajustes.js`; na tela "Mais", `admin.html` e `RESUMOS` em `js/admin.js` |
| Botão "Voltar", ramo com flor que mostra quanto da página já desceu e botão de subir ao topo | `loja/src/componentes/Rolagem.tsx` (`.voltar`, `.galho` e `.subir` em `loja.css`); no celular o ramo fica só na margem, sem encostar na foto; ali o botão de subir e o do WhatsApp somem ao descer e voltam ao subir (`data-descendo` no `html`), para não cobrir preço nem botão; na página inicial o ramo só aparece depois que o banner sai da tela |
| "Editar" no carrinho (abre o produto com tudo o que ela escolheu e salva no lugar da peça antiga) | `marcarEdicao`, `linhaEmEdicao` e `adicionar` em `loja/src/estado/carrinho.ts`; a chave fica na aba, nunca no endereço |
| Espaço da sacola no celular | o rodapé mostra só o total e o botão; subtotal, desconto e entrega ficam no "Resumo", dentro da rolagem (`partesDoTotal` em `Carrinho.tsx`). Com tela baixa (teclado aberto ou celular deitado, até 480 px de altura) o rodapé vira uma linha só |
| Botão "Mandar a prévia" (imagem 1080 × 1920 feita no aparelho) | `loja/src/componentes/MandarPrevia.tsx` |
| Título e descrição de categoria e produto no Google | `lib/textos-do-google.js` (só diz nome, frase ou foto quando a peça aceita); `robots.txt` e `llms.txt` saem com o domínio certo por rota no `server.js` |
| Mensagem pronta do WhatsApp | loja: `linkWhatsApp` em `loja/src/compartilhado.ts`; demais telas: direto no HTML (`test/whatsapp-link.test.js` acusa link sem mensagem); painel: `js/admin.js`, `js/admin-pedidos.js`, `js/admin-producao.js` e `js/admin-ajustes.js` |
| Fotos que faltam tirar | `server/docs/FOTOS-PARA-FAZER.md`; print provisório não aparece em produto (`fotosDaLoja` em `lib/loja-dados.js`), só no banner |
| Política de trocas/privacidade | `politica.html` (itens `[a confirmar]`) |

## Mapa do sistema

Tudo fica em `server/` (é a pasta que a hospedagem usa como raiz). O
`express.static` só publica o que está em `PUBLIC_TOP_LEVEL` no `server.js`;
`lib/`, `scripts/`, `docs/`, `test/` e `marca.json` nunca saem na web.

- **Loja (React + TypeScript)**: `loja/src/` — `/`, `/categoria/:slug`,
  `/busca`, `/produto/:apelido` e o carrinho. O servidor monta o HTML
  (`lib/loja-ssr.js` + `loja-ssr/entrada-servidor.cjs`) com os dados de
  `lib/loja-dados.js`; o navegador baixa o React só depois da primeira
  pintura (`loja/src/entrada-cliente.tsx`).
- **Páginas**: `conta.html`,
  `pedidos.html` (minha conta), `acompanhar-pedido.html`, `avaliar.html`,
  `pagamento-pix.html` (QR Code próprio), `pagamento-sucesso/erro/pendente.html`,
  `redefinir-senha.html`, `politica.html`, `admin.html`, `404.html`,
  `429.html`, `manutencao.html`.
- **Navegador (`js/`)**: `pricing.js`, `regras-produto.js` e
  `produto-url.js` (compartilhados com o servidor e a loja), `admin.js` e
  `admin-loja.js` (painel), `auth.js`, `conta.js`, `pedidos.js`,
  `minha-conta.js`, `acompanhar-pedido.js`, `pagamento-pix.js`, `avaliar.js`.
- **Servidor**: `server.js` (rotas, checkout, webhook, painel), `lib/db.js`
  (SQLite: usuários, sessões, pedidos, cupons, produtos, avaliações,
  campanhas, fila de e-mail), `lib/auth.js` (senha bcrypt, cookie httpOnly,
  admin por hash de e-mail, 2FA), `lib/melhorEnvio.js`, `lib/rastreio.js`,
  `lib/email.js`, `lib/whatsapp.js`, `lib/instagram.js`, `lib/campanhas.js`,
  `lib/googleAuth.js`, `lib/xlsx.js`, `lib/pagamento.js` (assinatura do
  webhook e valor conferido), `lib/itens-pedido.js`, `lib/producao.js`.
- **Fluxo de compra**: carrinho → CEP (`/api/calculate-shipping`) → escolha
  Pix ou cartão/boleto → `/api/create-pix-payment` ou
  `/api/create-preference` (Mercado Pago Checkout Pro) → webhook
  `/api/webhook` confirma o pagamento consultando o Mercado Pago → avisos por
  e-mail/WhatsApp → painel gera etiqueta no Melhor Envio e rastreio (ou
  marca "retirado") →
  cliente acompanha em `acompanhar-pedido.html` e avalia em `avaliar.html`.
- **Painel** (`admin.html`): visual novo dentro de `.novo` (`css/admin-painel.css`;
  exemplo aprovado em `docs/superpowers/specs/2026-12-22-producao/exemplo.html`).
  Janelas, avisos, chamadas ao servidor e a imagem 3D da peça ficam em
  `js/admin-janela.js` (`window.ArteJanela`). Abre na
  **Produção** (`js/admin-producao.js`, `css/admin-producao.css`, etapas e prazo
  em `lib/etapas-pedido.js`, ver `server/docs/PAINEL-PRODUCAO.md`), único lugar
  que compra etiqueta. **Pedidos e Clientes** ficam em `js/admin-pedidos.js`
  (consulta, dados da cliente, arquivos, WhatsApp, avaliação, corrigir rastreio,
  apagar não pago, planilhas). **Produtos, Estampas e Cupons** ficam em
  `js/admin-produtos.js` (lista, fotos e corte, ordem, categorias, prazo, frete,
  descontos e guias; ver `server/docs/PAINEL-PRODUTOS.md`), e os Detalhes do
  produto em `js/admin-loja.js`. **Avaliações** em `js/admin-avaliacoes.js`.
  **Vendas do mês** em `js/admin-vendas.js` e **Ajustes da loja** (Depoimentos,
  Novidades, Mensagens, Avisos e Instagram, Cópia de segurança, Segurança) em
  `js/admin-ajustes.js`, que usa o histórico, o aviso de sair sem salvar e as
  janelas de `js/admin-produtos.js` (`window.ArteAdminProdutos.usar`). Ver
  `server/docs/PAINEL-AJUSTES.md`. `js/admin.js` só cuida da entrada
  (login, autenticador), das abas e de carregar os dados.
- **Estampas** (padrão que dá a volta na peça: flores, Brasília…): biblioteca
  no banco (`estampas` em `lib/db.js`, imagens em `lib/estampas.js`, 3
  exemplos em `lib/estampas-exemplo.js`, painel em `js/admin-produtos.js`),
  ligadas no produto em Produtos → Estampas (`config.estampas`). Regras e
  geometria da volta em `js/regras-produto.js` (`COBERTURA_DA_VOLTA`,
  `voltaDaPeca`): caneca 240 × 95 mm até a alça, emenda atrás da alça. Prévia
  2D (`EstampaNaPeca` em `Previa.tsx`), 3D (`Previa3D.tsx`) e arquivo de
  produção (`lib/producao.js`, camada "Estampa" com a imagem original) usam
  a mesma conta. Nome e frase sobre estampa ganham uma etiqueta lisa atrás
  para dar para ler. O servidor mede as letras com as fontes reais
  (`larguraDoTexto`), então o texto do arquivo sai do tamanho da prévia.
  Valem em caneca, xícara, garrafa e copo (dão a volta) e em boton,
  azulejo, placa e caixa (cobrem a face; prévia plana via `superficiePlana`
  em `Previa.tsx`, boton recortado em círculo no arquivo). Cada estampa tem
  "Serve para" (coluna `moldes`, filtro em `estampasDisponiveis`). O painel
  tem a aba **Estampas** no menu.
- **Estampa criada pela cliente** (`config.estampas.propria {padrao, imagem,
  preco}`, escolha em `personalizacao.estampaPropria`): "Montar padrão"
  (desenho ou foto dela repetidos, cores da `PALETA_DA_ESTAMPA`, tamanho e
  espaço em mm, xadrez) ou "Enviar imagem". Regras e validação em
  `js/regras-produto.js` (`validarEstampaPropria`, `MOTIVOS_DA_ESTAMPA`);
  desenho do padrão em `js/estampa-propria.js` (`svgDoPadrao`,
  `conteudoDoPadrao`), usado pela loja (`loja/src/estado/estampa-propria.ts`)
  e pelo arquivo de produção (`estampaPropriaDoItem` no `server.js`). A foto
  usa o mesmo envio e prazo de guarda das fotos da personalização
  (`fotosDaPersonalizacao` em `lib/itens-pedido.js`).
- **Tamanho de cada produto**: `config.tamanho {largura, altura}` em mm
  (painel → produto → Prévia da arte → Área de impressão). Padrões por molde
  em `MEDIDAS_DO_MOLDE` e conta final em `medidaDaPeca`
  (`js/regras-produto.js`): variação com medida no nome > tamanho do produto >
  texto da medida > padrão do molde. Vale para o arquivo de produção e o
  tamanho real do padrão da estampa.
- **Efeitos** (inspirados no React Bits, sem biblioteca):
  `loja/src/componentes/efeitos/efeitos.ts` (`soltarFaiscas` no botão de
  comprar, `inclinacao` nos cartões de tipo e na foto do produto); o selo do
  banner gira (`.selo-giro`) e o cartão de Botons descola (`.adesivo`) só
  com CSS em `loja.css`. Tudo parado com movimento reduzido.
- **Tarefas periódicas**: `POST /api/interno/tarefas-periodicas` com
  `Authorization: Bearer CRON_SECRET` a cada 15 min (hospedagem sem cron).
  Inclui o backup diário fora do servidor e a limpeza de registros antigos.
- **Segurança** (detalhes em `server/docs/SECURITY-AUDIT.md`, rodada de
  29/10/2026; testes em `test/seguranca-*.test.js`, `npm run seguranca`):
  - pagamento: máquina de estados em `lib/estado-do-pedido.js` (pedido pago
    nunca volta, efeitos uma vez só), API do Mercado Pago em
    `lib/mercado-pago-api.js`, assinatura em `lib/pagamento.js`;
  - painel: só app autenticador, `exigirConfirmacaoRecente` nas
    `ROTAS_SENSIVEIS` do `server.js`, janela do código e volta de acesso vencido em `js/admin-seguranca.js`, aba
    Segurança em Ajustes da loja (`js/admin-eventos.js`);
  - eventos e alertas: `lib/eventos-seguranca.js` (tabela
    `eventos_seguranca`); toda ação sensível nova deve chamar
    `eventos.registrar`;
  - dados: criptografia transparente em `lib/cofre.js` (todo `db.prepare`
    decifra na leitura; campo sensível novo precisa de `cofre.cifrar` na
    gravação e entrar em `CAMPOS_CIFRADOS` no `lib/db.js`);
  - IP e produção: `lib/ambiente.js` (`TRUST_PROXY`); senhas em
    `lib/senhas.js`; endereço em `lib/endereco.js`; fotos em
    `lib/fila-de-imagens.js` (cada módulo que pinta cria a própria fila com
    `criarFila`; nunca pedir vaga dentro de uma tarefa da mesma fila, trava); backup em `lib/backup-remoto.js`; registro sem
    dado pessoal em `lib/registro.js` (usar `resumoDeErro`, nunca o erro cru).

## Documentos

- `REGRAS.md` — instruções do Caio (ler sempre antes de mudar).
- `PLANO.md` — plano da loja de canecas, fases e decisões.
- `README.md` — visão geral e como rodar.
- `server/docs/CONFIGURACAO.md` — cada variável do `.env`.
- `DEPLOY-HOSTINGER.md` — publicação na Hostinger.
- `server/docs/SECURITY-AUDIT.md` — decisões de segurança.
- `server/docs/instagram-setup.md` — token do Instagram.
- `server/docs/PEDIDO-DA-CLIENTE.md` — lista do que pedir para a Janaina.
- `server/docs/PAINEL-PRODUCAO.md` — etapas do pedido, prazo e planilhas da aba Produção.
- `server/docs/PAINEL-AJUSTES.md` — como usar Vendas do mês e Ajustes da loja.
- `server/docs/PAINEL-PRODUTOS.md` — como usar Produtos e Estampas no painel.
- `server/docs/ESTUDIO-E-PEDIDO.md` — cor do texto, resolução, guias, conferência, combinações sem estoque, regra Pix × cupom, pacote de produção e conciliação.
- `server/docs/PRODUTOS-CONFERIDOS.md` — os 77 produtos comparados com o catálogo de 25/12/2026, o que foi corrigido e o que falta a Janaina responder.
- `server/docs/DESEMPENHO.md` — medições, o que deixou o site rápido, o que não funcionou e como refazer as letras.
- `server/docs/CHECKLIST-DEPLOY.md` — o que conferir antes e depois de publicar.
- `server/docs/RESPOSTA-A-INCIDENTE.md` — o que fazer se algo der errado.
