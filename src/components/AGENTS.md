# Feature rules
- Android downloads use the private `downloads` bucket and database-enforced master-only publishing; prepare signed attachment links before clicks and never overwrite APK paths. Why: authenticated downloads remain reliable and old versions remain intact.
- Product categories and school groups are independent; Nova Entrega has no category filter (categories serve Cadastros and reports). Why: a school group must never hide products, and the delivery flow stays short.
- Despesas report has Sintético (by category) and Analítico (one row per entry) modes built by `expenseDetail` in src/lib/reports.ts (tested). Why: one rule for screen, print and PDF.
- Every Sair button calls `signOutToLogin` (src/lib/sign-out.ts): sign out, local fallback, full reload to `/login`. Why: a refused sign-out or cached screen must never strand the user.
- App install: `src/lib/install.ts` captures the browser install prompt from `__root` and picks per-device instructions (tested); UI is `InstalarApp` in Ajuda. Why: one place decides button vs. manual steps.
- Cadastro reports (Escolas, Produtos) filter by group/category name through `filterByLabel`/`labelOptions` in src/lib/reports.ts (tested), sharing the `category` filter field that is cleared on leaving a report. Why: one filter rule for screen, print and PDF.
- Lucro por Produto / por Escola use `profitBy`/`profitLine` in src/lib/reports.ts (tested): sales = stored subtotals, cost = quantity × current product cost, same basis as Fechamento. Why: profit reports must agree with the closing.
- Report Excel export goes through `buildReportXlsx` (src/lib/report-xlsx.ts, tested `xlsxCell`), fed by the same `ReportDoc` as screen and PDF; right-aligned columns become real numbers. Why: one data source for every output.
- Comunicados: `public.announcements` (master writes, authenticated reads active); banner `Comunicados` in Painel, management in the Master tab; dismissal is per device. Why: master broadcasts, users only read.
