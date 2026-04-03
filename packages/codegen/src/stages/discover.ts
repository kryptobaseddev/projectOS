import path from 'node:path';
import { glob } from 'glob';
import type { ZodTypeAny } from 'zod';

/**
 * A schema discovered from the contracts package.
 */
export interface DiscoveredSchema {
	/** The domain the schema belongs to (e.g. `"core"`). */
	domain: string;
	/** The short name of the schema (e.g. `"Error"`). */
	name: string;
	/** The fully qualified name in `domain.name` format. */
	qualifiedName: string;
	/** The Zod schema instance. */
	schema: ZodTypeAny;
	/** The relative file path where the schema was discovered. */
	filePath: string;
}

/**
 * Discover all schema files in the contracts package.
 *
 * @remarks
 * Stage 1 of the codegen pipeline. Scans the compiled contracts directory
 * for `*.schema.js` files, imports their `__schemas` exports, and builds
 * a flat registry of domain-qualified schemas.
 *
 * @example
 * ```typescript
 * const schemas = await discover('packages/contracts/dist');
 * console.log(schemas.map(s => s.qualifiedName));
 * ```
 *
 * @param contractsDir - The path to the compiled contracts directory
 * @returns An array of discovered schemas with domain qualification
 */
export async function discover(contractsDir: string): Promise<DiscoveredSchema[]> {
	const pattern = path.join(contractsDir, '**/*.schema.js');
	const files = await glob(pattern, { posix: true });
	const schemas: DiscoveredSchema[] = [];

	for (const filePath of files) {
		const relativePath = path.relative(contractsDir, filePath);
		const parts = relativePath.split(path.sep);

		// Domain is the directory name (e.g., "core" from "core/error.schema.js")
		const domain = parts.length > 1 ? parts[0] : 'root';

		const mod = await import(path.resolve(filePath));
		const exported = mod.__schemas;

		if (!exported || typeof exported !== 'object') continue;

		for (const [name, schema] of Object.entries(exported)) {
			schemas.push({
				domain,
				name,
				qualifiedName: `${domain}.${name}`,
				schema: schema as ZodTypeAny,
				filePath: relativePath,
			});
		}
	}

	return schemas;
}
