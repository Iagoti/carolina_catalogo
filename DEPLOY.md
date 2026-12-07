# Publicar em produção (Firebase Hosting)

Todos os comandos são executados no terminal, dentro da pasta do projeto.

## Subir uma alteração para produção

```bash
npm run deploy
```

Gera o build do catálogo e do admin e publica os dois. Antes, pare o `npm start` (`Ctrl+C`).

Cadastrar, editar ou excluir produtos no admin **não** precisa de deploy. Ele só é necessário quando o código muda.

## Primeira vez (configuração)

Execute uma única vez, nesta ordem:

```bash
# 1. Entrar com a conta Google do Firebase (abre o navegador)
npx -y firebase-tools login

# 2. Criar o site do painel admin
npx -y firebase-tools hosting:sites:create carolina-admin-4f298

# 3. Publicar
npm run deploy
```

Se o nome `carolina-admin-4f298` já estiver em uso, escolha outro e troque também no arquivo `.firebaserc`.

Não use `npm install -g firebase-tools`: dá erro de permissão (`EACCES`). O `npx` dispensa a instalação.

## Endereços

- Catálogo: https://carolina-catalogo-4f298.web.app
- Admin: https://carolina-admin-4f298.web.app

Se o login do admin falhar em produção: Console do Firebase → Authentication → Settings → Domínios autorizados → adicionar `carolina-admin-4f298.web.app`.

## Publicar só um dos sites

```bash
# só o catálogo
npx ng build catalogo && npx -y firebase-tools deploy --only hosting:catalogo

# só o admin
npx ng build admin && npx -y firebase-tools deploy --only hosting:admin
```

## Regras do banco (`firestore.rules`)

Só é preciso publicar quando as regras mudarem.

**Atenção:** antes, troque `COLOQUE_O_EMAIL_DO_ADMIN@exemplo.com` no arquivo pelo e-mail do admin. Publicar com o e-mail de exemplo bloqueia o painel.

```bash
npx -y firebase-tools deploy --only firestore:rules
```

Nunca rode `firebase deploy` sem `--only`, pois ele publica as regras junto.

## Voltar para a versão anterior

Console do Firebase → Hosting → escolha o site → Histórico de versões → menu da versão desejada → **Reverter**.
