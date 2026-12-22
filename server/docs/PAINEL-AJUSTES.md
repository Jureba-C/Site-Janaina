# Vendas do mês e Ajustes da loja

## Vendas do mês

O valor grande é o total dos pedidos pagos no mês, com frete. Toque em uma
barra para ver outro mês (os últimos 6). "Ver mais números" mostra como
pagaram, as categorias (sem o frete), o total desde o começo e a situação de
todos os pedidos.

## Ajustes da loja

| Linha | Para que serve |
|---|---|
| Prazo, frete e descontos | Vale para a loja inteira |
| Categorias | Grupos do menu da loja |
| Depoimentos | Elogios do WhatsApp e do Instagram, no máximo 6. Só entram com a autorização da cliente. Dá para esconder sem apagar |
| Novidades por e-mail | Escreva, guarde o rascunho, mande um teste para você e só então envie. Enviar pede o código do autenticador |
| Mensagens | Formulário de contato. "Responder" abre o WhatsApp |
| Avisos e Instagram | Testar o aviso de venda e reconectar o Instagram |
| Cópia de segurança | Planilha com tudo ou a cópia protegida, que só abre com a chave do Caio |
| Segurança | Acessos dos últimos 30 dias e "Desconectar todo mundo" |

## Para quem mexe no código

- As telas se registram com `ArteAdminProdutos.usar(aba, container, {achar, ficha, lista, acoes, aoAbrir, emProdutos})`.
- Os endereços internos são `depoimentos/3`, `novidades/5`, `depoimentos/novo`.
- "Saindo aos poucos" é a novidade que já entrou toda na fila mas ainda tem e-mail para sair.
- As rotas das fotos do topo continuam no servidor, sem tela no painel.
