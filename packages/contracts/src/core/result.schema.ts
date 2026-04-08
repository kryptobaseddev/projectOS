import { z } from 'zod';

/**
 * Successful result envelope schema.
 *
 * @remarks
 * Zod object schema with `ok: true` literal and an unknown `value` field.
 * Part of the core domain (v1.0.0).
 */
export const ResultOk = z
	.object({
		ok: z.literal(true),
		value: z.unknown(),
	})
	.describe('Successful result envelope');

/**
 * Inferred TypeScript type for the ResultOk schema.
 *
 * @see {@link ResultOk}
 */
export type ResultOk = z.infer<typeof ResultOk>;

/**
 * Error result envelope schema.
 *
 * @remarks
 * Zod object schema with `ok: false` literal and an error object containing
 * `code`, `message`, and optional `context`.
 * Part of the core domain (v1.0.0).
 */
export const ResultErr = z
	.object({
		ok: z.literal(false),
		error: z.object({
			code: z.string(),
			message: z.string(),
			context: z.record(z.string(), z.unknown()).optional(),
		}),
	})
	.describe('Error result envelope');

/**
 * Inferred TypeScript type for the ResultErr schema.
 *
 * @see {@link ResultErr}
 */
export type ResultErr = z.infer<typeof ResultErr>;

/**
 * Discriminated union result type schema.
 *
 * @remarks
 * Zod discriminated union on the `ok` field: `ok: true` with a value (ResultOk),
 * or `ok: false` with an error (ResultErr).
 *
 * @see {@link ResultOk}
 * @see {@link ResultErr}
 * Part of the core domain (v1.0.0).
 */
export const Result = z
	.discriminatedUnion('ok', [ResultOk, ResultErr])
	.describe('Discriminated union result type — ok: true with value, or ok: false with error');

/**
 * Inferred TypeScript type for the Result schema.
 *
 * @see {@link Result}
 */
export type Result = z.infer<typeof Result>;

/**
 * Internal schema map for the result module.
 *
 * @remarks
 * Used by the schema registry to discover and register all result schemas.
 */
export const __schemas = { ResultOk, ResultErr, Result } as const;
