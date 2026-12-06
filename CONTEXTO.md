# Contexto do projeto – Carolina

Documento de passagem de contexto, gerado a partir da conversa de design no claude.ai. Use este arquivo como ponto de partida no Claude Code.

## Objetivo

Catálogo online da loja **Carolina** ("Para todos os estilos"). A compra é finalizada pelo WhatsApp. O projeto não terá backend próprio.

## Escopo

**Catálogo público**
- Listagem de produtos em grade.
- Busca, filtro por categoria e ordenação ("Ordem do catálogo", "Nome A–Z", "Menor preço", "Maior preço").
- Botão "Adicionar ao carrinho" em cada produto.
- Responsivo: funciona no desktop e no celular.
- Sem área de cliente. O menu "Minha conta" foi removido.

**Carrinho**
- Lista de itens, com controle de quantidade e remoção.
- Total do pedido.
- Botão "Finalizar pelo WhatsApp", que abre o WhatsApp com a mensagem pronta.

**Mensagem do WhatsApp**
- Lista os produtos do carrinho, com tamanho, quantidade e preço.
- Inclui o total.

**Tema**
- Modo escuro como padrão.
- Modo claro disponível, com botão no cabeçalho ("Modo claro" / "Modo escuro").

**Painel admin**
- Cadastro de produto: foto, nome, categoria, preço, tamanhos, descrição.
- Tabela de produtos cadastrados, com ações de editar e ocultar.
- No mockup, só existe no tema escuro.

## Mockup

- Link: https://claude.ai/artifact/BhxPhCyY6G42igbqR7J1PC
- Telas no canvas:
  - Catálogo desktop (escuro) — `Main.dc.html`
  - Catálogo celular (escuro) — `Mobile.dc.html`
  - Carrinho e WhatsApp (escuro) — `Carrinho.dc.html`
  - Painel admin (escuro) — `Admin.dc.html`
  - Catálogo desktop (claro) — `Main-claro.dc.html`
  - Catálogo celular (claro) — `Mobile-claro.dc.html`
  - Carrinho e WhatsApp (claro) — `Carrinho-claro.dc.html`
- Nomes de produtos, preços, categorias e tamanhos são placeholders.
- Logo: arquivo enviado pelo usuário, com fundo preto. No tema claro ele aparece dentro de uma faixa preta.
- Referência de estrutura: site Gil Smartphones (catálogo). Só parte da página foi analisada: banner, filtros, ordenação e grade de produtos. Os cards e o fluxo do carrinho não foram vistos.

## Paleta (extraída do logo)

| Token | Escuro | Claro |
|---|---|---|
| Fundo | `#0B0B0B` | `#FAF8F4` |
| Superfície | `#141414` | `#FFFFFF` |
| Dourado (preenchimento) | `#D4A95A` | `#8A6A22` |
| Texto | `#FFFFFF` | `#1A1A1A` |

Fontes usadas no mockup: Playfair Display (títulos) e Inter (texto).

## Decisões tomadas

- Projeto em **Angular**, organizado como **monorepo**, preferencialmente com **Nx**.
- Duas aplicações: `catalogo` (loja pública) e `admin` (painel de produtos).
- Bibliotecas: `produtos` (domínio, acesso a dados e componentes de UI), `carrinho` e `shared`.
- **Sem backend próprio.** O Angular acessa o banco pelo SDK do navegador.
- Padrão de repositório: componentes → service → interface `ProductRepository` → implementação concreta. Assim, dá para trocar o banco sem mexer nas telas.
- O admin precisa de **login**, e a proteção de escrita deve estar nas **regras do banco**. Leitura é pública. Escrita só para usuário autenticado. A proteção não pode ficar só na tela.

## Pendências (a definir)

1. **Banco de dados:** Firebase (Firestore + Authentication) ou Supabase (PostgreSQL + Auth).
2. **Número do WhatsApp** da loja, usado no link de finalização.
3. **Login do admin:** método de autenticação e quem terá acesso.
4. **Carrinho:** se deve persistir ao recarregar a página (por exemplo, no localStorage).
5. **Produtos reais:** nomes, preços, fotos, categorias e tamanhos definitivos.
6. **Admin no tema claro:** a decidir.
7. **Protótipo clicável:** a decidir. O mockup atual é estático, então busca, filtros e botões não funcionam.
8. **Pedidos:** a confirmar se pedidos precisam ser salvos no banco, ou se basta a mensagem enviada ao WhatsApp.

## Modelo de dados preliminar (a confirmar)

```
Product {
  id: string
  nome: string
  categoria: string        // Vestidos, Blusas, Calças, Acessórios (placeholders)
  preco: number
  tamanhos: string[]       // P, M, G, GG (placeholders)
  descricao: string
  fotoUrl: string
  ativo: boolean           // "Ocultar" no admin = ativo: false
}
```

## Como começar no Claude Code

1. Ler este arquivo.
2. Confirmar as pendências 1 e 2 (banco e número do WhatsApp).
3. Pedir o plano de criação do monorepo, com a estrutura de pastas e a interface do repositório.
4. Depois, implementar primeiro o catálogo público, e em seguida o admin.
