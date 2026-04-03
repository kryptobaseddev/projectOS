import fs from 'node:fs/promises';
import path from 'node:path';
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { DiscoveredSchema } from './discover.js';

/**
 * A JSON Schema generated from a discovered Zod schema.
 */
export interface GeneratedJsonSchema {
	/** The fully qualified name in `domain.name` format. */
	qualifiedName: string;
	/** The domain this schema belongs to. */
	domain: string;
	/** The short name of the schema. */
	name: string;
	/** The relative file path of the generated JSON Schema file. */
	filePath: string;
	/** The JSON Schema object with projectOS metadata. */
	schema: Record<string, unknown>;
}

/**
 * Convert each discovered Zod schema to JSON Schema and write output files.
 *
 * @remarks
 * Stage 2 of the codegen pipeline. Converts each discovered Zod schema to a
 * JSON Schema file and writes it to `outputDir/\{domain\}/\{name\}.json`.
 * Each generated schema is enriched with projectOS metadata including
 * `$id`, `x-projectos-domain`, and `x-projectos-qualified-name`.
 *
 * @example
 * ```typescript
 * const jsonSchemas = await generateJsonSchemas(schemas, 'generated/json-schema');
 * console.log(jsonSchemas.length);
 * ```
 *
 * @param schemas - The discovered Zod schemas to convert
 * @param outputDir - The directory to write JSON Schema files to
 * @returns An array of generated JSON Schema descriptors
 */
export async function generateJsonSchemas(
	schemas: DiscoveredSchema[],
	outputDir: string,
): Promise<GeneratedJsonSchema[]> {
	const results: GeneratedJsonSchema[] = [];

	for (const entry of schemas) {
		const jsonSchema = zodToJsonSchema(entry.schema, {
			name: entry.name,
			$refStrategy: 'none',
		});

		// Add projectOS metadata
		const enriched = {
			$schema: 'https://json-schema.org/draft/2020-12/schema',
			$id: `https://projectos.dev/schemas/${entry.domain}/${entry.name}.json`,
			'x-projectos-domain': entry.domain,
			'x-projectos-qualified-name': entry.qualifiedName,
			...jsonSchema,
		};

		const domainDir = path.join(outputDir, entry.domain);
		await fs.mkdir(domainDir, { recursive: true });

		const filePath = path.join(domainDir, `${entry.name}.json`);
		await fs.writeFile(filePath, `${JSON.stringify(enriched, null, 2)}\n`);

		results.push({
			qualifiedName: entry.qualifiedName,
			domain: entry.domain,
			name: entry.name,
			filePath: path.relative(process.cwd(), filePath),
			schema: enriched,
		});
	}

	return results;
}
