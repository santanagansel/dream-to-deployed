# Feature rules
- Android downloads use the private `downloads` bucket and database-enforced master-only publishing; prepare signed attachment links before clicks and never overwrite APK paths. Why: authenticated downloads remain reliable and old versions remain intact.
- Product categories and school groups are independent; category filtering applies after school contract selection. Why: selecting a school group must never hide unrelated products or alter contract prices.
- Every Sair button calls `signOutToLogin` (src/lib/sign-out.ts): sign out, local fallback, full reload to `/login`. Why: a refused sign-out or cached screen must never strand the user.
- App install: `src/lib/install.ts` captures the browser install prompt from `__root` and picks per-device instructions (tested); UI is `InstalarApp` in Ajuda. Why: one place decides button vs. manual steps.
