# Template Requirements — api-server (v2)

Hard requirements for what `pos init --type api-server` MUST produce.
The generated project must be 95% complete — only UI/UX tweaks needed.

## Non-Negotiable Stack

| Layer | Tool | Version Policy |
|-------|------|---------------|
| Frontend | SvelteKit 5 (Svelte 5 runes: $state, $derived, $effect, $props) | Always latest |
| UI Kit | DaisyUI on Tailwind CSS 4 — ALL components mapped and available | Always latest |
| ORM | Drizzle ORM + drizzle-kit | Always latest |
| Database | SQLite via better-sqlite3 (local-first default) | Always latest |
| API | Hono on Node.js | Already implemented |
| Validation | Zod schemas (contract-first, already implemented) | Already implemented |
| Type Safety | Full chain: Zod → Drizzle table → API route → SvelteKit form | Mandatory |

## What Gets Generated

### packages/contracts/ (already exists)
- Zod schemas per domain (entity, Create, Update)
- `__schemas` export convention

### packages/db/
- `drizzle.config.ts` — SQLite configuration
- `src/schema.ts` — Drizzle table definitions DERIVED from Zod contracts
- `src/client.ts` — Database client singleton
- `src/migrations/` — Initial migration auto-generated
- `src/seed.ts` — Optional seed data

### packages/api/
- Hono routes per domain (already exists)
- **Upgraded**: routes use Drizzle queries, not in-memory Map
- Proper error handling with Result types
- CORS configured for SvelteKit dev server

### packages/web/
- SvelteKit 5 app with:
  - `src/routes/` — Pages per domain (list, detail, create, edit)
  - `src/lib/components/` — DaisyUI component wrappers (typed)
  - `src/lib/api.ts` — Typed API client (fetch wrapper using Zod schemas)
  - `src/lib/stores/` — Svelte 5 runes-based state ($state, $derived)
  - `tailwind.config.ts` — Tailwind + DaisyUI configured
  - `app.css` — Base styles with DaisyUI theme

### packages/sdk/
- Re-exports contracts + IO (already exists)
- Shared by both API and Web packages

### Root
- `pnpm dev` starts BOTH API (port 3000) + SvelteKit (port 5173)
- `pnpm db:push` runs Drizzle migrations
- `pnpm db:studio` opens Drizzle Studio

## Manifest Gates

The `{name}.manifest.json` MUST include gates that the LLM checks off:

```json
{
  "gates": {
    "contracts": { "status": "complete", "schemas": 9, "domains": 3 },
    "database": { "status": "complete", "tables": 3, "migrations": 1 },
    "api": { "status": "complete", "routes": 15, "validated": true },
    "frontend": { "status": "complete", "pages": 6, "components": "daisyui" },
    "security": { "status": "complete", "cors": true, "inputValidation": true },
    "build": { "status": "complete", "typecheck": "pass", "lint": "pass" }
  }
}
```

The LLM MUST verify each gate passes before declaring the scaffold complete.
Missing gates = the project is not done.

## Type Chain (the whole point)

```
Zod Schema (SSoT)
    ↓ z.infer<>
TypeScript Type
    ↓ drizzle table definition
Drizzle Table (mirrors Zod shape)
    ↓ drizzle queries
API Route Handler (validates input with Zod, queries with Drizzle)
    ↓ fetch + Zod parse
SvelteKit Page (typed API client, Zod validates response)
    ↓ DaisyUI components
User Interface (forms validate with same Zod schemas)
```

One schema change propagates everywhere. Zero manual sync.

## DaisyUI Component Mapping

The generated `packages/web/src/lib/components/` should include typed wrappers:
- `Button.svelte` — maps to daisyui btn variants
- `Input.svelte` — text input with Zod error display
- `Select.svelte` — dropdown from Zod enum
- `Badge.svelte` — status/tag display
- `Card.svelte` — entity card layout
- `Modal.svelte` — create/edit forms
- `Table.svelte` — entity list with sort/filter
- `Toast.svelte` — success/error notifications
- `Navbar.svelte` — app navigation
- `Sidebar.svelte` — domain navigation

Each component is typed and uses DaisyUI classes. No raw Tailwind in pages.

## What the LLM Does in Follow-up Sessions

After `pos init`, the LLM helps with:
1. UI/UX customization (themes, layouts, page flow)
2. Adding new domains (pos add-contract, then fill in the chain)
3. Business logic in API routes
4. Frontend-specific features (search, filters, real-time updates)

What the LLM does NOT redo:
- Database schema (derived from contracts)
- API route structure (generated from contracts)
- Type wiring (automatic from Zod → Drizzle → API → SvelteKit)
- Build pipeline (set in stone by projectOS)
