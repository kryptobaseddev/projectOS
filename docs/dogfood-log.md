# projectOS Dogfood Log

Real-world end-to-end test of the `pos` CLI driven by natural language conversation.

## Test Setup
- **Date**: 2026-04-03
- **LLM harness**: Claude Code (but testing as if any LLM tool)
- **Flow**: Human describes idea -> LLM translates to `pos` CLI commands -> validate output

## Session Log

### What went well
- Natural language -> CLI flags translation was smooth
- `pos init` created the project, manifest, AGENTS.md, domain directories in one shot
- JSON output is clean and parseable — LLM can verify success programmatically
- Domain directories created correctly (thoughts, todos, tags + core)
- Manifest captures the full intent (description, template, framework, domains)
- **AFTER FIX**: `pos init --type api-server` generates 31 real files including:
  - Zod schema files per domain with entity + Create + Update types
  - Hono API routes per domain with full CRUD (GET list, GET by id, POST, PATCH, DELETE)
  - All package.json + tsconfig.json for every sub-package
  - turbo.json, biome.json, CLAUDE.md, AGENTS.md with endpoint docs
  - Result type in io package
  - SDK barrel re-exporting everything
- `pnpm install && pnpm build` — zero errors on first try
- API server starts and all endpoints work: health, CRUD for thoughts/todos/tags
- Zod validation runs on every POST/PATCH — rejects bad input with structured errors
- All responses use `{ ok: true/false, result/error }` envelope
- **Total time from conversation to running API: ~3 minutes**

### What went wrong
- First version of `pos init` generated empty directories with no source files (fixed)
- forge-ts emitted 144 stale .js/.d.ts files into src/ dirs, breaking tsup builds (bug filed: kryptobaseddev/forge-ts#28)
- Stale PID files from daemon tests caused CONFLICT errors on restart (need auto-cleanup)

### Improvements needed
- **CRITICAL: `pos init` creates empty directories but no actual source files**. The domain dirs (thoughts/, todos/, tags/) are empty. There are no schema files, no package.json files in the sub-packages, no tsconfig files. The scaffold is a skeleton with no bones.
  - **Expected**: `pos init --type api-server` should generate starter schema files (e.g., `thought.schema.ts` with a basic Thought type), package.json for each sub-package, tsconfig.json, and at minimum a `src/index.ts` barrel
  - **Expected**: The api-server template should also scaffold a `packages/api/` with a Hono server entry point
  - **Impact**: Without these, the user (or LLM) has to write ALL boilerplate from scratch. The scaffold is just directories.
- ~~`pos init` doesn't generate a CLAUDE.md~~ FIXED
- ~~No `turbo.json` or `biome.json` generated~~ FIXED
- ~~No `.schema.ts` template files~~ FIXED — generates per-domain schemas
- ~~`--framework hono` flag doesn't scaffold anything~~ FIXED — generates Hono routes + server
- Schema files use generic field names (title/content) — should be smarter about domain-specific fields based on the domain name
- No database layer — in-memory store only (acceptable for scaffold, needs upgrade path)
- `pos init` should also run `git init` and create initial commit
- AGENTS.md should include the full API endpoint docs with example curl commands
- No test files generated — should scaffold basic vitest tests per route
- The `--json` nextSteps field is good but could include the full command sequence as a script
