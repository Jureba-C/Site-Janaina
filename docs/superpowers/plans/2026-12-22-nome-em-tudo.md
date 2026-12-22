# Seu nome em tudo — plano de construção

> **Para quem executa:** usar superpowers:executing-plans, tarefa por tarefa. Execução direta nesta sessão: o Caio aprovou o desenho e mandou começar em 22/12/2026.

**Objetivo:** a pessoa digita um nome e a loja inteira aparece com ele, com presente guiado logo abaixo do banner.

**Arquitetura:** o servidor manda no resumo de cada produto como ele abre (arte, letra, cor); o navegador guarda o nome e redesenha os cartões. A prateleira usa imagens prontas feitas em 3D, com o nome em texto por cima.

**Tecnologia:** Node 24, Express 5, `node:sqlite`, React 19 + TypeScript + Vite com SSR, sharp, Playwright e Three.js (só para gerar imagens).

**Desenho:** `docs/superpowers/specs/2026-12-22-nome-em-tudo-design.md`

## Regras gerais

- Zero comentários no código; nomes em português; explicação só em `.md`.
- O nome tem até 20 letras, sem emoji e sem espaço sobrando; fica só no aparelho, nunca no servidor nem no endereço.
- Nada de rolagem para o lado de 320 a 1920 px; com movimento reduzido, tudo parado no lugar.
- Página inicial até 7.103 px a 390 px de largura, sem three.js nela; LCP até 1,6 s.
- Testes nunca usam a porta 3333, `data.db` nem `.env`: porta própria e `DB_PATH` isolado.
- Cada tarefa termina com `npm run verificar`, `npm run conferir`, capturas olhadas, commit e push em `claude/auditoria-celular`. Publicar só com "pode subir".

## O que mais pode dar errado

1. Navegador sem `localStorage` (Instagram, aba anônima): o nome vale na página, sem erro. (Tarefa 1)
2. Nome só com emoji ou espaços: conta como sem nome. (Tarefa 1)
3. Pessoa digita no campo do produto antes de a página terminar de carregar: o nome da loja não apaga o dela. (Tarefa 1)
4. Ocasião com menos de três produtos disponíveis: a prateleira mostra os que há, sem buraco nem placa vazia. (Tarefa 3)
5. Compartilhamento cancelado pela pessoa: fecha em silêncio, sem mensagem de erro. (Tarefa 4)

## Tarefa 1 — Nome na loja

**Arquivos:** `js/regras-produto.js`, `lib/loja-dados.js`, `lib/catalogo.js`, `loja/src/estado/nome.ts` (novo), `loja/src/componentes/CampoNome.tsx` (novo), `CartaoProduto.tsx`, `Busca.tsx`, `Categoria.tsx`, `Produto.tsx`, `tipos.ts`, `loja.css`; teste `test/nome-na-loja.test.js`; `scripts/conferir-site.js`.

**Entrega:** `regras.limparNome(valor): string`; `useNome(): string`; `guardarNome(valor: string): void`; `<CampoNome id className? />`; `<FaixaDoNome />`; `ProdutoResumo` com `recebeNome: boolean`, `arte: string`, `letra: string`.

- [ ] Testes: `limparNome("  Ana   Lú 🌸 ") === "Ana Lú"`; `limparNome("🌸") === ""`; 25 letras viram 20; exatamente 12 produtos com `recebeNome` falso; `arte` igual a `escolhasPadrao(p).personalizacao.arte`; acessório que não é caixa tem molde `nenhum`; a caneca de alça colorida leva no resumo a primeira cor disponível.
- [ ] Implementar. Com nome, o cartão mostra o desenho; sem nome, a foto ou o desenho com "Seu nome". Mágicas aparecem aquecidas, com "aparece com o calor". Molde `nenhum` sem foto vira cartão de texto.
- [ ] Página do produto abre com o nome preenchido só se o campo estiver vazio.
- [ ] `conferir`: com nome guardado, os cartões mostram o nome, o "x" apaga, "Trocar" muda, e o produto abre preenchido; repetir com `localStorage` bloqueado.

## Tarefa 2 — Banner e página inicial

**Arquivos:** `loja/src/componentes/BannerDoTopo.tsx` (sai de `Inicio.tsx`), `Inicio.tsx`, `lib/loja-dados.js`, `loja.css`; testes `vitrine-tipos` e `hero-fotos`.

**Entrega:** `PaginaInicio.canecaDoBanner: { produto: ProdutoResumo; cores: { id, nome, hex }[] } | null`.

- [ ] Testes: a caneca é a de alça colorida com quatro cores; esgotada ou oculta, entra a primeira caneca disponível sem cores; ipê e caixa de presente vão com desenho.
- [ ] Campo, cores, legenda "feita para Lara" ou "feita para você", segunda polaroid "11 cores", 10 s no primeiro banner e parada ao tocar no campo ou na cor.
- [ ] O botão leva a cor em `?cor=<id>`; o nome não vai no endereço. O produto lê e valida a cor pelas opções disponíveis.
- [ ] "Mais pedidas com o nome Lara", 6 produtos por aba no celular; tipos, ipês, casamentos e empresas com desenhos; Instagram sem a grade.
- [ ] Tudo até as cores cabe em 360 × 640.

## Tarefa 3 — Presente guiado

**Arquivos:** `lib/presentes.js` (novo), `loja/src/componentes/PresenteGuiado.tsx` (novo), `loja/src/estado/prateleira.ts` (novo), `scripts/prateleira/` (cena e gerador), `img/prateleira/*.webp`, `loja.css`; teste `test/presentes.test.js`.

**Entrega:** `ocasioesDePresente(visiveis): { slug, nome, para, exemplo, ideias: { produto: ProdutoResumo; peca: string }[] }[]`.

- [ ] Testes: oito ocasiões na ordem do desenho; até três ideias disponíveis, de tipos diferentes quando houver; nenhum produto abre duas ocasiões quando há alternativa; toda `peca` tem a imagem larga e a estreita no disco; ocasião com um só produto traz uma ideia.
- [ ] Modelar garrafa, copo, boton e as cores de alça usadas; gerar as imagens; levar CSS e animação do protótipo.
- [ ] Carregar perto da tela, decodificar antes de animar e trocar as peças ao escolher outro adesivo. Empresa ganha o botão de orçamento.
- [ ] Repetir folga de texto em 29 larguras, balanço e fluidez.

## Tarefa 4 — Mandar a prévia

**Arquivos:** `loja/src/estado/previaParaMandar.ts` (novo), `loja/src/componentes/MandarPrevia.tsx` (novo), `Produto.tsx`, `loja.css`; `scripts/conferir-site.js`.

- [ ] Imagem de 1080 × 1920 feita no aparelho com `svgComoImagem`, logo, @ e "prévia ilustrativa".
- [ ] Usa `navigator.share` com arquivo quando `canShare` aceita; senão, mostra a imagem para salvar e o link do WhatsApp. Cancelar não é erro.
- [ ] `conferir`: a imagem sai com 1080 × 1920 e nenhum pedido ao servidor leva o nome.

## Tarefa 5 — Fotos

**Arquivos:** `lib/loja-dados.js`, `scripts/gerar-marca.js`, `img/og-loja.jpg`, `admin.html`, `js/admin.js`, `server/docs/FOTOS-PARA-FAZER.md`; teste `test/fotos-provisorias.test.js`.

- [ ] Teste: nenhuma foto `/img/provisorias/` nas páginas, mesmo salva no painel, fora as três dos banners; foto enviada pelo painel aparece no cartão e nos Ipês.
- [ ] Nova `og-loja.jpg`, lista de fotos e aba "Fotos do topo" fora do menu.

## Tarefa 6 — Revisão completa

- [ ] Percorrer do nome ao pagamento de teste; conferir em 320, 360, 390, 768, 1440 e 1920 px, com e sem movimento, e com o navegador do Instagram simulado.
- [ ] Medir altura, LCP e tempo ao digitar (até 200 ms com processador 4× mais lento).
- [ ] Revisão de código por um revisor novo; atualizar `CLAUDE.md` e `PLANO.md`.
