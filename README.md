# Carolina – catálogo

Monorepo Angular 21 (Angular CLI workspace): apps `catalogo` e `admin`; libs `produtos`, `carrinho`, `shared`. Backend: Firebase (Firestore + Auth), sem servidor próprio.

## Configurar
1. Crie um projeto Firebase (plano Spark), ative **Firestore** e **Authentication → E-mail/senha**; crie o usuário admin.
2. Preencha `projects/shared/src/lib/loja.config.ts` (config do Firebase e número do WhatsApp).
3. Coloque o e-mail do admin em `firestore.rules` e publique as regras (`firebase deploy --only firestore:rules`).
4. `npm start` (catálogo) · `npx ng serve admin` (painel).

## Economia de leituras (plano gratuito)
- Catálogo em cache no IndexedDB; abre instantâneo e, por 1 min, faz **0 requisições**.
- Depois disso lê só `meta/catalogo` (1 doc); a lista só é baixada se o admin alterou algo (campo `versao`).
- Imagens vão comprimidas (WebP, ≤1400px, qualidade 0.92, ≤700 KB) dentro do doc do produto, então ficam no mesmo cache. Firebase Storage exige plano pago, por isso não é usado; trocar é só criar outra implementação de `ProductRepository`.
- Carrinho persiste no localStorage.
