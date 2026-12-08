# Feature rules
- Android downloads use the private `downloads` bucket and database-enforced master-only publishing; prepare signed attachment links before clicks and never overwrite APK paths. Why: authenticated downloads remain reliable and old versions remain intact.
- Product categories and school groups are independent; Nova Entrega has no category filter (categories serve Cadastros and reports). Why: a school group must never hide products, and the delivery flow stays short.
- Despesas report has Sintético (by category) and Analítico (one row per entry) modes built by `expenseDetail` in src/lib/reports.ts (tested). Why: one rule for screen, print and PDF.
- Every Sair button calls `signOutToLogin` (src/lib/sign-out.ts): sign out, local fallback, full reload to `/login`. Why: a refused sign-out or cached screen must never strand the user.
- App install: `src/lib/install.ts` captures the browser install prompt from `__root` and picks per-device instructions (tested); UI is `InstalarApp` in Ajuda. Why: one place decides button vs. manual steps.
- Cadastro reports (Escolas, Produtos) filter by group/category name through `filterByLabel`/`labelOptions` in src/lib/reports.ts (tested), sharing the `category` filter field that is cleared on leaving a report. Why: one filter rule for screen, print and PDF.
