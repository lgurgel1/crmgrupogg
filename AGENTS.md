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

## CRM Lustro (imported from a Next.js repo)
- The panel lives under the pathless `src/routes/_app` layout with `ssr: false`, because the Supabase session is stored in the browser and RLS needs it for every read.
- Imported components keep Next-style navigation through `@/lib/navegar` (Link/useRouter/usePathname/useSearchParams shim over TanStack Router), so ported code stays close to the original.
- `@/types/database` re-exports the generated Supabase types so the imported code always matches the live schema; never hand-edit table types.
- Respondi webhooks live under `src/routes/api/public/webhook/*`: intake verifies `RESPONDI_WEBHOOK_TOKEN`; reprocessing verifies an authenticated group administrator because it reads existing private events.
- Respondi intake uses the service-only `gg_receber_respondi` transaction for tenant selection, first-stage insertion and ten-minute phone deduplication; this prevents concurrent deliveries from creating duplicates without overwriting existing leads.
- tsconfig keeps `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `noPropertyAccessFromIndexSignature` off so the imported code compiles unchanged.
- Multi-company: every main `*_lustro` table has `organizacao_id`; the browser sends the chosen company in the `x-gg-org` header (`@/lib/empresa`), and RLS (`gg_tem_acesso` + `gg_no_escopo`) filters reads while the `gg_definir_org` trigger stamps inserts. Never filter by company only in the client.
- Financial math (MRR/TCV, receivables, expense totals, rateio) lives only in pure functions in `src/lib/financeiro-gg.ts` with tests in `src/test/financeiro-gg.test.ts`; screens just render their output so the rules stay testable.
- Manual client registration uses an authenticated server function and the RLS-bound `gg_cadastrar_cliente` transaction to keep client creation and optional lead conversion atomic; reported historical payments are client metadata, not duplicate finance entries.
- Server-function calls attach the current Supabase bearer through `src/lib/attach-auth.ts` so the existing browser-owned session is validated by server middleware.
- Playbook reads/writes the existing `playbook_documentos` table straight from the browser (RLS scopes by company); markdown rules (anchors, script text, lead placeholders, search) live as pure functions in `src/lib/playbook.ts` with tests in `src/test/playbook*.test.ts*`.
- Modo ligação (`/ligacao/$leadId`) splits `modo_ligacao` playbook docs by `<!-- etapa:CHAVE -->` markers and builds the BANT summary with pure functions in `src/lib/modo-ligacao.ts` (tests in `src/test/modo-ligacao.test.ts`); answers persist only through `salvar_qualificacao_lustro`, and the full-screen view portals to `document.body` because the panel's animated wrapper traps `position: fixed`.
- Call results and callbacks go through one global flow (`src/lib/fluxo-ligacao.ts` + `src/components/cadencia/fluxo-ligacao.tsx`, mounted in the shell): every "Atendeu" opens "Como terminou a ligação?", and every user-chosen return date/time is saved only with `cadencia_agendar_retorno_local` sending Recife date/time as text (pure rules in `src/lib/retorno.ts`, tests in `src/test/retorno.test.ts`), so the browser timezone never shifts the time.
