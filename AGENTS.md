# projectOS

Contract-first, LLM-optimized monorepo scaffold. Types defined once in Zod, derived everywhere.

## Build and Run

```bash
pnpm install          # install all workspace dependencies
pnpm build            # build all packages (Turborepo)
pnpm codegen          # run codegen pipeline (Zod -> JSON Schema -> SDK)
pnpm typecheck        # type-check all packages
pnpm lint             # lint + format check (Biome)
pnpm test             # run tests (Vitest)
```

## Architecture

This is a **contract-first** monorepo. All types are defined as Zod schemas in `@projectos/contracts`. Everything else derives from them.

```
@projectos/contracts  (Zod schemas — single source of truth)
       |
       +---> @projectos/codegen  (generates JSON Schema + SDK barrel)
       |
       +---> @projectos/io       (Result monad, errors, logger, config)
       |           |
       +-----------+---> @projectos/sdk  (what downstream projects import)
```

## Key Rules

- **Contracts are the SSoT**: All types live in `packages/contracts/src/{domain}/*.schema.ts`
- **Never edit `generated/`**: These files are produced by `pnpm codegen`
- **Import from SDK**: Downstream packages import from `@projectos/sdk`, not contracts or io directly
- **Result over exceptions**: Use `Result<T, E>` from `@projectos/io` for error handling
- **Schema convention**: Every `.schema.ts` exports Zod schemas, `z.infer` types, and a `__schemas` record

## Adding Types

1. Create `packages/contracts/src/{domain}/{name}.schema.ts`
2. Export `__schemas` record with all schemas
3. Add to domain barrel + `_registry.ts`
4. Run `pnpm codegen`

See `projectos.manifest.json` for full extension point documentation.
