# projectOS

Contract-first, LLM-optimized CLI scaffold that generates full-stack TypeScript apps from natural language.

```bash
pos init myapp --type api-server --domains users,orders --framework hono --json
# -> 49 files: Zod schemas, Drizzle+SQLite, Hono API, SvelteKit 5+DaisyUI
# -> pnpm install && pnpm build && pnpm dev -> running app
```

## What It Does

You describe an app. An LLM translates your description into `pos init` flags. ProjectOS generates a complete, buildable, runnable full-stack project — not empty directories, not boilerplate, a real app with database persistence, typed API routes, and a themed frontend.

**Stack:** Zod -> Drizzle ORM + SQLite -> Hono API -> SvelteKit 5 + DaisyUI 5

## Quick Start

```bash
# From the projectOS repo
pnpm install
pnpm build

# Scaffold a new project
node packages/cli/dist/index.js init my-app \
  --type api-server \
  --description "My awesome app" \
  --domains users,posts,tags \
  --framework hono \
  --path /path/to/projects

# Run the generated project
cd /path/to/projects/my-app
pnpm install
pnpm build
pnpm dev
```

## Packages

| Package | Role |
|---------|------|
| `@projectos/contracts` | Zod schemas — single source of truth (core + cli domains) |
| `@projectos/io` | Result monad, IOError, logger (pino), config, env, context |
| `@projectos/codegen` | Zod -> JSON Schema -> SDK barrel pipeline |
| `@projectos/sdk` | Consumer-facing re-exports |
| `@projectos/cli-kernel` | 5-layer runtime: platform, daemon, services, IPC, CLI surface |
| `@projectos/cli` | `pos` CLI with composable generators |

## Generated Project Structure

```
my-app/
  packages/
    contracts/     # Zod schemas per domain (entity, Create, Update)
    db/            # Drizzle ORM + SQLite (auto-creates tables)
    api/           # Hono routes with CRUD per domain (backed by Drizzle)
    web/           # SvelteKit 5 + DaisyUI (typed API client, domain pages)
    io/            # Result<T,E> type
    sdk/           # Re-exports contracts + IO
  AGENTS.md        # LLM agent instructions
  CLAUDE.md        # Points to manifest + agents
  {name}.manifest.json  # LLM-readable project descriptor
```

## CLI Commands

| Command | Description |
|---------|-------------|
| `pos init <name>` | Scaffold a new project (all flags passable non-interactively) |
| `pos codegen` | Run Zod -> JSON Schema -> SDK pipeline |
| `pos validate --json` | Type-check with structured error output |
| `pos dev` | Start daemon with codegen + validation services |
| `pos manifest` | Regenerate project manifest |
| `pos daemon start\|stop\|status` | Manage background daemon |

## Type Chain

One Zod schema change propagates everywhere:

```
Zod Schema (contracts/)
    -> Drizzle Table (db/)
    -> API Route Handler (api/)
    -> SvelteKit Page (web/)
    -> DaisyUI Form (web/)
```

## LLM Agent Workflow

```
Human: "I want a todo app with thoughts and tags"
   |
   v
LLM: pos init brainfart --type api-server --domains thoughts,todos,tags --json
   |
   v
49 files generated -> pnpm install -> pnpm build -> running app
   |
   v
LLM: curl -X POST localhost:3000/api/thoughts -d '{"title":"Ship it"}'
   |
   v
Human sees it live in the browser at localhost:5173
```

## Documentation

- `docs/CLI-KERNEL-SPEC.md` — 1,336-line specification for the CLI kernel architecture
- `docs/TEMPLATE-REQUIREMENTS.md` — Requirements for what scaffolds must produce
- `docs/dogfood-log.md` — Real-world testing findings
- `research/cli-architecture-patterns.md` — Research report on CLI patterns
- `projectos.manifest.json` — Machine-readable project descriptor

## forge-ts Compliance

212 symbols documented, 0 errors, 0 warnings. Run `npx forge-ts check` to verify.

## License

MIT
