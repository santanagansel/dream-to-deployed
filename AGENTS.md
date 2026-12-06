<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Keep brand colors in global semantic tokens and use the Button highlight variant for emphasized delivery actions. Why: one theme controls the entire interface without changing business logic or thermal-print readability.
- Roles live in `public.user_roles` (master/user); the first account created becomes master via the signup trigger. Why: avoids privilege escalation and bootstraps the admin.
- Access state (pending/blocked/expired/active) is computed in `src/lib/access.ts` from profile status + `expires_at`; tested in `src/test/access.test.ts`. Why: one rule for gate and admin list.
- Every business-data table has an owner `user_id uuid not null default auth.uid()` with RLS `user_id = public.tenant_id()` (owner id, or the owner of a team member) for all operations, default `public.tenant_id()`. Why: each tenant sees only its own data; team members share the owner's.
- Email confirmation is off (auto-confirm); access is granted only by master approval. Why: the user chose master approval as the only gate.
- Each user's brand (company data + logo) lives in `public.brand_settings` (one row per user_id) and private bucket `logos` under `<user_id>/`; read via `src/hooks/use-brand.ts` and printed on delivery receipts. Why: per-tenant branding on prints.
- WhatsApp copy of a delivery uses a `wa.me` link built in `src/lib/whatsapp.ts` (tested) to the school's number, only when brand `whatsapp_enabled`. Why: no Business API account; user taps send.
- Delivery history filtering and deletion live in `src/lib/delivery-history.ts`; delete only the parent delivery under owner RLS and rely on the existing FK cascade for its items. Why: one atomic deletion avoids orphan items and partial removals.
- Financeiro: `invoices` group deliveries via `deliveries.invoice_id`; `cash_entries` hold entradas/saídas. Multi-row changes go through SECURITY INVOKER RPCs (`create_invoice`, `pay_invoice`, `unpay_invoice`, `delete_cash_entry`) so they stay atomic under owner RLS; totals/consolidation in `src/lib/financeiro.ts` (tested). Why: mirrors the original server.js transactions.
- Minha Equipe: `team_members(member_id, owner_id)`; members are created/removed only by `src/lib/team.functions.ts` (admin client, caller must not be a member). Members inherit the owner's access via RPC `tenant_access`. Never trust user metadata for team links. Why: prevents joining another tenant at signup.
- Estoque: `products.stock` + `stock_movements`; manual moves via RPC `move_stock`, deliveries decrement/restore through trigger on `delivery_items`. Reports aggregate in `src/lib/reports.ts` (tested). Why: one stock rule for every path.
- Invoicing is per product: `delivery_items.invoice_id` (deliveries.invoice_id is deprecated). RPCs `create_invoice_items` / `remove_invoice_items` (pending invoices only); triggers block deleting any delivery or item that is invoiced. Why: schools ask for invoices of a set value, leftover items wait for the next invoice, and invoiced receipts must stay intact.
- Installable app: manifest in `public/manifest.json` (plugin `manifest: false`), icons in `public/icons/`; offline via `vite-plugin-pwa` generateSW registered only from `src/lib/pwa.ts`, which refuses dev/preview hosts and `?sw=off`. Why: offline on the published app without stale caches in previews.
- Logo is v2 (`hortanet_*_v2`); old pointers kept for earlier deployments.
- Dashboard receipt shortcuts reuse ComprovanteModal and the history receipt data shape. Why: reprints and WhatsApp copies stay consistent across both screens.
- Dashboard daily totals query all deliveries for the local calendar date, independently of the recent-delivery limit. Why: the daily count and value must not omit older deliveries made today.

- School contracts live in `public.school_products` (school, product, contract price, contracted qty). Nova Entrega shows only contracted products at contract price (all products when a school has none); balance = contracted − delivered, logic in `src/lib/contracts.ts` (tested). Why: each school has its own contract and quotas.
- Invoices: dedicated A4 document + jsPDF export (repeated headers, page numbers, signature), colors from print tokens. Why: legible multi-page exports.
- Invoice deletion uses a BEFORE DELETE validation trigger plus the shared canDeleteInvoice predicate and a pending-status filter in the UI. Why: protects received invoices even with stale screens or direct requests.
- Delivery editing: shared EditarEntrega dialog + SECURITY INVOKER `edit_delivery` RPC (snapshot checks, locks, quantity-delta stock triggers; invoiced deliveries reject changes). Why: atomic, consistent corrections.
- Reports render a letterheaded A4 document (`#report-doc`, print tokens) and export via `src/lib/report-pdf.ts` (jsPDF, repeated headers, page numbers); period presets and percentages live in `src/lib/reports.ts` (tested). Why: printed and shared reports match the invoice's professional look.
- Expense categories: `public.expense_categories` per tenant, seeded by `useExpenseCategories`; saídas keep the name in `cash_entries`, renames propagate. Why: reports group consistently.
- Caixa is monthly; saldo anterior computed live by `monthClosing` (financeiro.ts). Why: past edits flow forward.

- Password recovery is manual: master resets via `resetUserPassword` (src/lib/admin.functions.ts, admin client, caller must be master); users change their own via `updateUser` with current_password. No reset e-mail. Why: VPS has no SMTP; support handles forgotten passwords.

- Subscriptions: `profiles.monthly_fee/phone`, master-only `subscription_payments`; payment + renewal via RPC `register_subscription_payment`; bonus/renew/warning/summary rules in `src/lib/subscriptions.ts` (tested). Why: one atomic renewal and one rule for master screen and user warning.
- Portal da Escola: `school_accounts` logins managed only by `src/lib/school-portal.functions.ts`; portal data via admin `getSchoolPortal` scoped to the caller's school (no costs). Why: schools see only their own data without opening tenant RLS.
- Logo: resize via `src/lib/image-resize.ts`. Why: light prints.
- Training videos: `public.tutorial_videos` (master writes, authenticated reads active); link parsing in `src/lib/videos.ts` (tested); master tab Vídeos also downloads the sales presentation PDF (`src/lib/apresentacao-pdf.ts`). Why: videos hosted on YouTube/Vimeo keep VPS load and bandwidth low.
