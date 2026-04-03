import type { ZodTypeAny, z } from 'zod';
import type { IOError } from './errors.js';
import { validation } from './errors.js';
import type { Result } from './result.js';
import { err, ok } from './result.js';

/**
 * Options for loading and validating configuration from environment variables.
 *
 * @remarks
 * Provides a declarative way to bind environment variables to a typed
 * configuration object validated by a Zod schema. Environment variable
 * names are derived by upper-casing and underscore-separating the schema
 * keys, then prepending the configured prefix.
 *
 * @typeParam T - The Zod schema type used for validation
 */
export interface ConfigOptions<T extends ZodTypeAny> {
	/** The configuration namespace name, used to derive the default env prefix. */
	name: string;
	/** The Zod schema used to validate the merged configuration. */
	schema: T;
	/**
	 * Default values to use when environment variables are not set.
	 *
	 * @defaultValue `undefined`
	 */
	defaults?: Partial<z.infer<T>>;
	/**
	 * The prefix for environment variable names (e.g. `'APP'` maps `dbHost` to `APP_DB_HOST`).
	 *
	 * @defaultValue Derived from `name` by upper-casing and replacing non-alphanumerics with underscores
	 */
	envPrefix?: string;
	/**
	 * A custom environment variable source to read from instead of `process.env`.
	 *
	 * @defaultValue `process.env`
	 */
	env?: Record<string, string | undefined>;
}

/**
 * Loads and validates configuration from environment variables against a Zod schema.
 *
 * @remarks
 * Merges default values with environment variables, then validates the result
 * against the provided Zod schema. Environment variables are matched by
 * upper-casing schema keys and prefixing with `envPrefix`. For example,
 * schema key `dbHost` with prefix `APP` maps to env var `APP_DB_HOST`.
 *
 * @example
 * ```typescript
 * import { z } from 'zod';
 * import { loadConfig, isOk } from '@projectos/io';
 *
 * const schema = z.object({ port: z.coerce.number(), host: z.string() });
 * const result = loadConfig({ name: 'server', schema, defaults: { port: 3000 } });
 * if (isOk(result)) {
 *   console.log(result.value.port);
 * }
 * ```
 *
 * @typeParam T - The Zod schema type used for validation
 * @param options - Configuration loading options including schema and defaults
 * @returns A Result containing the validated config or a validation IOError
 */
export function loadConfig<T extends ZodTypeAny>(
	options: ConfigOptions<T>,
): Result<z.infer<T>, IOError> {
	const prefix = options.envPrefix ?? options.name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
	const envSource = options.env ?? process.env;

	const envValues: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(envSource)) {
		if (key.startsWith(`${prefix}_`)) {
			const configKey = envKeyToConfigKey(key.slice(prefix.length + 1));
			envValues[configKey] = value;
		}
	}

	const merged = { ...options.defaults, ...envValues };
	const parsed = options.schema.safeParse(merged);

	if (!parsed.success) {
		return err(
			validation(`Config validation failed for "${options.name}"`, {
				issues: parsed.error.issues,
			}),
		);
	}

	return ok(parsed.data as z.infer<T>);
}

function envKeyToConfigKey(envKey: string): string {
	return envKey.toLowerCase().replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}
