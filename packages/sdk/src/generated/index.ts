/**
 * @packageDocumentation Auto-generated SDK barrel produced by `@projectos/codegen`. Do not edit by hand. Consumers should import from `@projectos/sdk`, not this module directly.
 */

import type { ZodType } from 'zod';

// === Validators ===

/**
 * Validate data against the cli.TransportType schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { TransportType } from '@projectos/contracts';

/**
 * Validate data against the cli.ServerCapabilities schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ServerCapabilities } from '@projectos/contracts';

/**
 * Validate data against the cli.ServiceInfo schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ServiceInfo } from '@projectos/contracts';

/**
 * Validate data against the cli.ServiceCommand schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ServiceCommand } from '@projectos/contracts';

/**
 * Validate data against the cli.ServiceStatus schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ServiceStatus } from '@projectos/contracts';

/**
 * Validate data against the cli.ServiceHealth schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ServiceHealth } from '@projectos/contracts';

/**
 * Validate data against the cli.DaemonHealth schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { DaemonHealth } from '@projectos/contracts';

/**
 * Validate data against the cli.DaemonConfig schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { DaemonConfig } from '@projectos/contracts';

/**
 * Validate data against the cli.CliConfig schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { CliConfig } from '@projectos/contracts';

/**
 * Validate data against the cli.MessageType schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { MessageType } from '@projectos/contracts';

/**
 * Validate data against the cli.IpcRequest schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { IpcRequest } from '@projectos/contracts';

/**
 * Validate data against the cli.IpcResponse schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { IpcResponse } from '@projectos/contracts';

/**
 * Validate data against the cli.IpcEvent schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { IpcEvent } from '@projectos/contracts';

/**
 * Validate data against the core.ResultOk schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ResultOk } from '@projectos/contracts';

/**
 * Validate data against the core.ResultErr schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ResultErr } from '@projectos/contracts';

/**
 * Validate data against the core.Result schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { Result } from '@projectos/contracts';

/**
 * Validate data against the core.OffsetPagination schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { OffsetPagination } from '@projectos/contracts';

/**
 * Validate data against the core.CursorPagination schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { CursorPagination } from '@projectos/contracts';

/**
 * Validate data against the core.PageInfo schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { PageInfo } from '@projectos/contracts';

/**
 * Validate data against the core.Id schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { Id } from '@projectos/contracts';

/**
 * Validate data against the core.Timestamps schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { Timestamps } from '@projectos/contracts';

/**
 * Validate data against the core.SoftDeletable schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { SoftDeletable } from '@projectos/contracts';

/**
 * Validate data against the core.AuditMeta schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { AuditMeta } from '@projectos/contracts';

/**
 * Validate data against the core.Versioned schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { Versioned } from '@projectos/contracts';

/**
 * Validate data against the core.ErrorCode schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ErrorCode } from '@projectos/contracts';

/**
 * Validate data against the core.ErrorEnvelope schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ErrorEnvelope } from '@projectos/contracts';

/**
 * Validate data against the core.ValidationError schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ValidationError } from '@projectos/contracts';

/**
 * Validate data against the core.ValidationResult schema.
 * @returns Parsed and validated data, or null if validation fails.
 */
export { ValidationResult } from '@projectos/contracts';

// === Schema Map ===

import { schemaRegistry } from '@projectos/contracts';

/**
 * Look up a Zod schema by its domain-qualified name.
 * @remarks Returns `undefined` when the name is not registered.
 * @param qualifiedName - Fully qualified name in `domain.Name` form.
 * @returns The registered Zod schema, or `undefined` if unknown.
 * @internal
 */
export function getSchema(qualifiedName: string): ZodType | undefined {
	return schemaRegistry[qualifiedName];
}

/**
 * List every domain-qualified schema name in the registry.
 * @remarks Order is not guaranteed — sort before display if needed.
 * @returns Array of `domain.Name` keys registered at codegen time.
 * @internal
 */
export function listSchemas(): string[] {
	return Object.keys(schemaRegistry);
}

/**
 * Validate arbitrary data against a registered schema.
 * @remarks Looks up the schema by `qualifiedName`, runs `safeParse`, and
 * returns a tagged Result. On success, `value` is typed as `T`.
 * @typeParam T - Expected parsed output type.
 * @param qualifiedName - Fully qualified schema name in `domain.Name` form.
 * @param data - Arbitrary input to validate.
 * @returns Success Result with `value`, or error Result with parsed issues.
 * @internal
 */
export function validate<T>(
	qualifiedName: string,
	data: unknown,
): { ok: true; value: T } | { ok: false; errors: Array<{ path: string; message: string }> } {
	const schema = getSchema(qualifiedName);
	if (!schema) return { ok: false, errors: [{ path: '', message: `Unknown schema: ${qualifiedName}` }] };
	const result = schema.safeParse(data);
	if (result.success) return { ok: true, value: result.data as T };
	return {
		ok: false,
		errors: result.error.issues.map((i) => ({
			path: i.path.join('.'),
			message: i.message,
		})),
	};
}
