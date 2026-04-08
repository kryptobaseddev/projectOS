import { z } from 'zod';

/**
 * Enumeration of standard error codes used across projectOS.
 *
 * @remarks
 * Zod enum schema defining the canonical set of error codes: UNKNOWN, NOT_FOUND,
 * VALIDATION, UNAUTHORIZED, FORBIDDEN, CONFLICT, TIMEOUT, IO_ERROR, CONFIG_ERROR,
 * and RATE_LIMITED. Part of the core domain (v1.0.0).
 */
export const ErrorCode = z.enum([
	'UNKNOWN',
	'NOT_FOUND',
	'VALIDATION',
	'UNAUTHORIZED',
	'FORBIDDEN',
	'CONFLICT',
	'TIMEOUT',
	'IO_ERROR',
	'CONFIG_ERROR',
	'RATE_LIMITED',
]);

/**
 * Inferred TypeScript type for the ErrorCode schema.
 *
 * @see {@link ErrorCode}
 */
export type ErrorCode = z.infer<typeof ErrorCode>;

/**
 * Standardized error envelope used across all projectOS packages.
 *
 * @remarks
 * Zod object schema containing a machine-readable `code`, human-readable `message`,
 * optional `context` map, optional `cause` string, and optional ISO 8601 `timestamp`.
 * Part of the core domain (v1.0.0).
 */
export const ErrorEnvelope = z
	.object({
		code: ErrorCode,
		message: z.string(),
		context: z.record(z.string(), z.unknown()).optional(),
		cause: z.string().optional(),
		timestamp: z.string().datetime().optional(),
	})
	.describe('Standardized error envelope used across all projectOS packages');

/**
 * Inferred TypeScript type for the ErrorEnvelope schema.
 *
 * @see {@link ErrorEnvelope}
 */
export type ErrorEnvelope = z.infer<typeof ErrorEnvelope>;

/**
 * Field-level validation error schema.
 *
 * @remarks
 * Zod object schema representing a single validation failure on a specific field,
 * with optional `expected` and `received` values for diagnostics.
 * Part of the core domain (v1.0.0).
 */
export const ValidationError = z
	.object({
		code: z.literal('VALIDATION'),
		message: z.string(),
		field: z.string(),
		expected: z.string().optional(),
		received: z.string().optional(),
	})
	.describe('Field-level validation error');

/**
 * Inferred TypeScript type for the ValidationError schema.
 *
 * @see {@link ValidationError}
 */
export type ValidationError = z.infer<typeof ValidationError>;

/**
 * Result of validating input against a schema.
 *
 * @remarks
 * Zod object schema with a boolean `valid` flag and an array of ValidationError items.
 *
 * @see {@link ValidationError}
 * Part of the core domain (v1.0.0).
 */
export const ValidationResult = z
	.object({
		valid: z.boolean(),
		errors: z.array(ValidationError),
	})
	.describe('Result of validating input against a schema');

/**
 * Inferred TypeScript type for the ValidationResult schema.
 *
 * @see {@link ValidationResult}
 */
export type ValidationResult = z.infer<typeof ValidationResult>;

/**
 * Internal schema map for the error module.
 *
 * @remarks
 * Used by the schema registry to discover and register all error schemas.
 */
export const __schemas = { ErrorCode, ErrorEnvelope, ValidationError, ValidationResult } as const;
