import path from 'node:path';
import { type DiscoveredSchema, discover } from './stages/discover.js';
import { type GeneratedJsonSchema, generateJsonSchemas } from './stages/json-schema.js';
import { generateSdkBarrel } from './stages/sdk-barrel.js';

/**
 * Result of a completed codegen pipeline run.
 */
export interface PipelineResult {
	/** The discovered Zod schemas from the contracts package. */
	schemas: DiscoveredSchema[];
	/** The generated JSON Schema files produced from the discovered schemas. */
	jsonSchemas: GeneratedJsonSchema[];
	/** The file path of the generated SDK barrel module. */
	sdkBarrelPath: string;
}

/**
 * Options that control the codegen pipeline execution.
 */
export interface PipelineOptions {
	/** The root directory of the projectOS monorepo. */
	rootDir: string;
	/**
	 * Which pipeline stage to run.
	 *
	 * @defaultValue `'all'`
	 */
	stage?: 'discover' | 'json-schema' | 'sdk-barrel' | 'all';
}

/**
 * Run the codegen pipeline.
 *
 * @remarks
 * Executes the codegen pipeline in up to three sequential stages:
 *   1. Discover — find all `.schema.ts` files and extract `__schemas`
 *   2. JSON Schema — convert Zod schemas to JSON Schema files
 *   3. SDK Barrel — generate SDK barrel with validators
 *
 * You can run individual stages by setting the `stage` option.
 *
 * @example
 * ```typescript
 * const result = await runPipeline({ rootDir: '/path/to/repo' });
 * console.log(result.schemas.length);
 * ```
 *
 * @param options - Configuration for the pipeline run including root directory and stage
 * @returns The pipeline result containing discovered schemas, JSON schemas, and barrel path
 */
export async function runPipeline(options: PipelineOptions): Promise<PipelineResult> {
	const { rootDir, stage = 'all' } = options;

	const contractsDist = path.join(rootDir, 'packages/contracts/dist');
	const jsonSchemaOut = path.join(rootDir, 'generated/json-schema');
	const sdkGeneratedOut = path.join(rootDir, 'packages/sdk/src/generated');

	// Stage 1: Discover
	console.log('[codegen] Stage 1: Discovering schemas...');
	const schemas = await discover(contractsDist);
	console.log(
		`[codegen]   Found ${schemas.length} schemas across ${new Set(schemas.map((s) => s.domain)).size} domains`,
	);

	if (stage === 'discover') {
		return { schemas, jsonSchemas: [], sdkBarrelPath: '' };
	}

	// Stage 2: JSON Schema
	console.log('[codegen] Stage 2: Generating JSON Schema...');
	const jsonSchemas = await generateJsonSchemas(schemas, jsonSchemaOut);
	console.log(`[codegen]   Generated ${jsonSchemas.length} JSON Schema files`);

	if (stage === 'json-schema') {
		return { schemas, jsonSchemas, sdkBarrelPath: '' };
	}

	// Stage 3: SDK Barrel
	console.log('[codegen] Stage 3: Generating SDK barrel...');
	const sdkBarrelPath = await generateSdkBarrel(schemas, sdkGeneratedOut);
	console.log(`[codegen]   Generated SDK barrel at ${sdkBarrelPath}`);

	return { schemas, jsonSchemas, sdkBarrelPath };
}
