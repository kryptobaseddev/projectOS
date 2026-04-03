import type { ZodTypeAny } from 'zod';
import { __schemas as cliCommandSchemas } from './cli/command.schema.js';
import { __schemas as cliConfigSchemas } from './cli/config.schema.js';
import { __schemas as cliHealthSchemas } from './cli/health.schema.js';
import { __schemas as cliServiceSchemas } from './cli/service.schema.js';
import { __schemas as cliTransportSchemas } from './cli/transport.schema.js';
import { __schemas as coreErrorSchemas } from './core/error.schema.js';
import { __schemas as coreMetadataSchemas } from './core/metadata.schema.js';
import { __schemas as corePaginationSchemas } from './core/pagination.schema.js';
import { __schemas as coreResultSchemas } from './core/result.schema.js';

function prefixKeys(
	prefix: string,
	schemas: Record<string, ZodTypeAny>,
): Record<string, ZodTypeAny> {
	const result: Record<string, ZodTypeAny> = {};
	for (const [key, value] of Object.entries(schemas)) {
		result[`${prefix}.${key}`] = value;
	}
	return result;
}

/**
 * Schema registry — maps domain-qualified names to Zod schemas.
 * Used by the codegen pipeline to discover and process all schemas.
 *
 * Keys follow the pattern: `{domain}.{SchemaName}`
 * Example: `core.ErrorCode`, `core.Result`
 */
export const schemaRegistry: Record<string, ZodTypeAny> = {
	...prefixKeys('core', coreResultSchemas),
	...prefixKeys('core', coreErrorSchemas),
	...prefixKeys('core', coreMetadataSchemas),
	...prefixKeys('core', corePaginationSchemas),
	...prefixKeys('cli', cliCommandSchemas),
	...prefixKeys('cli', cliConfigSchemas),
	...prefixKeys('cli', cliHealthSchemas),
	...prefixKeys('cli', cliServiceSchemas),
	...prefixKeys('cli', cliTransportSchemas),
};
