import { z } from 'zod';

/**
 * Offset-based pagination parameters schema.
 *
 * @remarks
 * Zod object schema with `offset` (default 0) and `limit` (default 20, max 100) fields.
 * Part of the core domain (v1.0.0).
 */
export const OffsetPagination = z
	.object({
		offset: z.number().int().nonnegative().default(0),
		limit: z.number().int().positive().max(100).default(20),
	})
	.describe('Offset-based pagination parameters');

/**
 * Inferred TypeScript type for the OffsetPagination schema.
 *
 * @see {@link OffsetPagination}
 */
export type OffsetPagination = z.infer<typeof OffsetPagination>;

/**
 * Cursor-based pagination parameters schema.
 *
 * @remarks
 * Zod object schema with optional `cursor`, `limit` (default 20, max 100),
 * and `direction` (forward or backward, default forward).
 * Part of the core domain (v1.0.0).
 */
export const CursorPagination = z
	.object({
		cursor: z.string().optional(),
		limit: z.number().int().positive().max(100).default(20),
		direction: z.enum(['forward', 'backward']).default('forward'),
	})
	.describe('Cursor-based pagination parameters');

/**
 * Inferred TypeScript type for the CursorPagination schema.
 *
 * @see {@link CursorPagination}
 */
export type CursorPagination = z.infer<typeof CursorPagination>;

/**
 * Pagination metadata returned with paginated results.
 *
 * @remarks
 * Zod object schema with `hasNextPage`, `hasPreviousPage` booleans, optional cursor
 * fields (`startCursor`, `endCursor`), and optional `totalCount`.
 * Part of the core domain (v1.0.0).
 */
export const PageInfo = z
	.object({
		hasNextPage: z.boolean(),
		hasPreviousPage: z.boolean(),
		startCursor: z.string().optional(),
		endCursor: z.string().optional(),
		totalCount: z.number().int().nonnegative().optional(),
	})
	.describe('Pagination metadata returned with paginated results');

/**
 * Inferred TypeScript type for the PageInfo schema.
 *
 * @see {@link PageInfo}
 */
export type PageInfo = z.infer<typeof PageInfo>;

/**
 * Internal schema map for the pagination module.
 *
 * @remarks
 * Used by the schema registry to discover and register all pagination schemas.
 */
export const __schemas = { OffsetPagination, CursorPagination, PageInfo } as const;
