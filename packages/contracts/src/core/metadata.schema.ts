import { z } from 'zod';

/**
 * UUID v4 identifier schema.
 *
 * @remarks
 * Zod schema that validates strings as UUID v4 identifiers.
 * Part of the core domain (v1.0.0).
 */
export const Id = z.string().uuid().describe('UUID v4 identifier');

/**
 * Inferred TypeScript type for the Id schema.
 *
 * @see {@link Id}
 */
export type Id = z.infer<typeof Id>;

/**
 * Standard creation and modification timestamps schema.
 *
 * @remarks
 * Zod object schema containing `createdAt` and `updatedAt` ISO 8601 datetime fields.
 * Part of the core domain (v1.0.0).
 */
export const Timestamps = z
	.object({
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.describe('Standard creation and modification timestamps');

/**
 * Inferred TypeScript type for the Timestamps schema.
 *
 * @see {@link Timestamps}
 */
export type Timestamps = z.infer<typeof Timestamps>;

/**
 * Soft-delete marker schema.
 *
 * @remarks
 * Zod object schema with a nullable `deletedAt` datetime field for soft-deletion tracking.
 * Part of the core domain (v1.0.0).
 */
export const SoftDeletable = z
	.object({
		deletedAt: z.string().datetime().nullable(),
	})
	.describe('Soft-delete marker');

/**
 * Inferred TypeScript type for the SoftDeletable schema.
 *
 * @see {@link SoftDeletable}
 */
export type SoftDeletable = z.infer<typeof SoftDeletable>;

/**
 * Audit trail with actor information schema.
 *
 * @remarks
 * Extends the Timestamps schema with `createdBy` and `updatedBy` actor strings.
 *
 * @see {@link Timestamps}
 * Part of the core domain (v1.0.0).
 */
export const AuditMeta = Timestamps.extend({
	createdBy: z.string(),
	updatedBy: z.string(),
}).describe('Audit trail with actor information');

/**
 * Inferred TypeScript type for the AuditMeta schema.
 *
 * @see {@link AuditMeta}
 */
export type AuditMeta = z.infer<typeof AuditMeta>;

/**
 * Optimistic concurrency version field schema.
 *
 * @remarks
 * Zod object schema with a positive integer `version` field for optimistic locking.
 * Part of the core domain (v1.0.0).
 */
export const Versioned = z
	.object({
		version: z.number().int().positive(),
	})
	.describe('Optimistic concurrency version field');

/**
 * Inferred TypeScript type for the Versioned schema.
 *
 * @see {@link Versioned}
 */
export type Versioned = z.infer<typeof Versioned>;

/**
 * Internal schema map for the metadata module.
 *
 * @remarks
 * Used by the schema registry to discover and register all metadata schemas.
 */
export const __schemas = { Id, Timestamps, SoftDeletable, AuditMeta, Versioned } as const;
