# projectos — API Reference

## Table of Contents

- [Functions](#functions)
- [Types](#types)
- [Constants](#constants)

## Functions

### `createFileWriter`

Create a `FileWriter` rooted at `rootDir`.

```typescript
(rootDir: string) => FileWriter
```

**Parameters:**

- `rootDir` — Directory that all written paths are resolved against.

**Returns:** A writer that records every path it writes.

### `capitalize`

```typescript
(s: string) => string
```

### `entityName`

Derive singular entity name from a domain name (e.g., "thoughts" - "Thought").

```typescript
(domain: string) => string
```

### `schemaFileName`

Derive schema filename from domain (e.g., "thoughts" - "thought").

```typescript
(domain: string) => string
```

### `generateDomainSchema`

Generate a Zod schema file + barrel for a domain. Produces: domain/entity.schema.ts and domain/index.ts

```typescript
(w: FileWriter, basePath: string, domain: string) => void
```

### `generateContractsIndex`

Generate the contracts barrel index that re-exports all domains.

```typescript
(w: FileWriter, basePath: string, domains: string[]) => void
```

### `generatePackage`

Generate a workspace package (package.json + tsconfig.json).

```typescript
(w: FileWriter, pkgPath: string, opts: PkgOptions, tsRefs?: string[], tsOpts?: Record<string, unknown>) => void
```

### `generateRouteFile`

Generate a Hono CRUD route file backed by Drizzle.

```typescript
(w: FileWriter, routesPath: string, domain: string, scope: string) => void
```

### `generateApiEntry`

Generate the Hono API entry point.

```typescript
(w: FileWriter, apiSrcPath: string, domains: string[], name: string) => void
```

### `generateRootConfigs`

Generate all root config files (tsconfig, turbo, biome, gitignore, etc).

```typescript
(w: FileWriter, name: string, description: string, isApiServer: boolean) => void
```

### `generateAgentsMd`

Generate AGENTS.md with full project documentation.

```typescript
(w: FileWriter, name: string, description: string, type: string, framework: string, domains: string[], isApiServer: boolean) => void
```

### `generateManifest`

Generate the LLM-readable project manifest.

```typescript
(w: FileWriter, name: string, description: string, type: string, framework: string, domains: string[], isApiServer: boolean) => void
```

### `generateDatabasePackage`

Generate the full database package with Drizzle ORM + SQLite.

```typescript
(w: FileWriter, scope: string, domains: string[]) => void
```

### `generateFrontendPackage`

Generate a full SvelteKit 5 + DaisyUI frontend package.

```typescript
(w: FileWriter, name: string, scope: string, description: string, domains: string[]) => void
```

## Types

### `FileWriter`

Tracked file writer that creates parent dirs and records all written paths.

```typescript
FileWriter
```

**Members:**

- `write`
- `files`

## Constants

### `codegenCommand`

CLI command that runs the codegen pipeline to convert Zod schemas to JSON Schema and SDK barrel exports.

```typescript
import("citty").CommandDef<{ stage: { type: "string"; description: string; default: string; }; json: { type: "boolean"; description: string; default: false; }; }>
```

### `devCommand`

CLI command that starts the projectOS development daemon in the foreground.

```typescript
import("citty").CommandDef<{ port: { type: "string"; description: string; }; json: { type: "boolean"; description: string; default: false; }; }>
```

### `initCommand`

CLI command that scaffolds a new projectOS project.

```typescript
import("citty").CommandDef<{ name: { type: "positional"; description: string; required: true; }; type: { type: "string"; description: string; default: string; }; description: { type: "string"; description: string; default: string; }; domains: { type: "string"; description: string; default: string; }; framework: { type: "string"; description: string; default: string; }; path: { type: "string"; description: string; }; json: { type: "boolean"; description: string; default: false; }; }>
```

### `manifestCommand`

CLI command that regenerates the `projectos.manifest.json` file from discovered packages.

```typescript
import("citty").CommandDef<{ json: { type: "boolean"; description: string; default: false; }; }>
```

### `validateCommand`

CLI command that runs TypeScript type-checking on the project for compile errors.

```typescript
import("citty").CommandDef<{ json: { type: "boolean"; description: string; default: false; }; }>
```
