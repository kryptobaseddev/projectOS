import fs from 'node:fs/promises';
import path from 'node:path';
import type { DiscoveredSchema } from './discover.js';

/**
 * Generate SDK barrel exports with validator functions.
 *
 * @remarks
 * Stage 3 of the codegen pipeline. Produces an auto-generated barrel file
 * that re-exports validators for each discovered schema and provides
 * runtime lookup and validation utilities.
 *
 * @example
 * ```typescript
 * const barrelPath = await generateSdkBarrel(schemas, 'packages/sdk/src/generated');
 * console.log(`Generated barrel at ${barrelPath}`);
 * ```
 *
 * @param schemas - The discovered schemas to generate barrel exports for
 * @param outputDir - The directory where the generated barrel file will be written
 * @returns The absolute file path of the generated barrel module
 */
export async function generateSdkBarrel(
	schemas: DiscoveredSchema[],
	outputDir: string,
): Promise<string> {
	const lines: string[] = [
		'/**',
		' * @packageDocumentation Auto-generated SDK barrel produced by `@projectos/codegen`. Do not edit by hand. Consumers should import from `@projectos/sdk`, not this module directly.',
		' */',
		'',
		`// Generated at: ${new Date().toISOString()}`,
		'',
		"import type { ZodType } from 'zod';",
		'',
	];

	// Group by domain
	const byDomain = new Map<string, DiscoveredSchema[]>();
	for (const schema of schemas) {
		const existing = byDomain.get(schema.domain) ?? [];
		existing.push(schema);
		byDomain.set(schema.domain, existing);
	}

	// Generate validator functions for each schema
	lines.push('// === Validators ===');
	lines.push('');

	for (const schema of schemas) {
		lines.push('/**');
		lines.push(` * Validate data against the ${schema.qualifiedName} schema.`);
		lines.push(' * @returns Parsed and validated data, or null if validation fails.');
		lines.push(' */');
		lines.push(`export { ${schema.name} } from '@projectos/contracts';`);
		lines.push('');
	}

	// Generate a schema map for runtime lookup
	lines.push('// === Schema Map ===');
	lines.push('');
	lines.push("import { schemaRegistry } from '@projectos/contracts';");
	lines.push('');
	lines.push('/**');
	lines.push(' * Look up a Zod schema by its domain-qualified name.');
	lines.push(' * @remarks Returns `undefined` when the name is not registered.');
	lines.push(' * @param qualifiedName - Fully qualified name in `domain.Name` form.');
	lines.push(' * @returns The registered Zod schema, or `undefined` if unknown.');
	lines.push(' * @internal');
	lines.push(' */');
	lines.push('export function getSchema(qualifiedName: string): ZodType | undefined {');
	lines.push('\treturn schemaRegistry[qualifiedName];');
	lines.push('}');
	lines.push('');
	lines.push('/**');
	lines.push(' * List every domain-qualified schema name in the registry.');
	lines.push(' * @remarks Order is not guaranteed — sort before display if needed.');
	lines.push(' * @returns Array of `domain.Name` keys registered at codegen time.');
	lines.push(' * @internal');
	lines.push(' */');
	lines.push('export function listSchemas(): string[] {');
	lines.push('\treturn Object.keys(schemaRegistry);');
	lines.push('}');
	lines.push('');

	// Generate validate function
	lines.push('/**');
	lines.push(' * Validate arbitrary data against a registered schema.');
	lines.push(' * @remarks Looks up the schema by `qualifiedName`, runs `safeParse`, and');
	lines.push(' * returns a tagged Result. On success, `value` is typed as `T`.');
	lines.push(' * @typeParam T - Expected parsed output type.');
	lines.push(' * @param qualifiedName - Fully qualified schema name in `domain.Name` form.');
	lines.push(' * @param data - Arbitrary input to validate.');
	lines.push(' * @returns Success Result with `value`, or error Result with parsed issues.');
	lines.push(' * @internal');
	lines.push(' */');
	lines.push('export function validate<T>(');
	lines.push('\tqualifiedName: string,');
	lines.push('\tdata: unknown,');
	lines.push(
		'): { ok: true; value: T } | { ok: false; errors: Array<{ path: string; message: string }> } {',
	);
	lines.push('\tconst schema = getSchema(qualifiedName);');
	lines.push(
		"\tif (!schema) return { ok: false, errors: [{ path: '', message: `Unknown schema: ${qualifiedName}` }] };",
	);
	lines.push('\tconst result = schema.safeParse(data);');
	lines.push('\tif (result.success) return { ok: true, value: result.data as T };');
	lines.push('\treturn {');
	lines.push('\t\tok: false,');
	lines.push('\t\terrors: result.error.issues.map((i) => ({');
	lines.push("\t\t\tpath: i.path.join('.'),");
	lines.push('\t\t\tmessage: i.message,');
	lines.push('\t\t})),');
	lines.push('\t};');
	lines.push('}');
	lines.push('');

	const outputFile = path.join(outputDir, 'index.ts');
	await fs.mkdir(outputDir, { recursive: true });
	await fs.writeFile(outputFile, lines.join('\n'));

	return outputFile;
}
