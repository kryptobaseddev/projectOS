# projectos-monorepo — Configuration Reference

## `ConfigOptions`

Options for loading and validating configuration from environment variables.

```typescript
import type { ConfigOptions } from "projectos-monorepo";

const config: Partial<ConfigOptions> = {
  // The configuration namespace name, used to derive the default env prefix.
  name: "...",
  // The Zod schema used to validate the merged configuration.
  schema: { /* ... */ },
  // Default values to use when environment variables are not set.
  defaults: { /* ... */ },
  // The prefix for environment variable names (e.g. `'APP'` maps `dbHost` to `APP_DB_HOST`).
  envPrefix: "...",
  // A custom environment variable source to read from instead of `process.env`.
  env: { /* ... */ },
};
```

| Property | Type | Description |
|----------|------|-------------|
| `name` | `string` | The configuration namespace name, used to derive the default env prefix. |
| `schema` | `T` | The Zod schema used to validate the merged configuration. |
| `defaults` | `Partial<z.core.output<T>> | undefined` | Default values to use when environment variables are not set. |
| `envPrefix` | `string | undefined` | The prefix for environment variable names (e.g. `'APP'` maps `dbHost` to `APP_DB_HOST`). |
| `env` | `Record<string, string | undefined> | undefined` | A custom environment variable source to read from instead of `process.env`. |
