/**
 * @packageDocumentation
 *
 * The `@projectos/codegen` package provides a multi-stage code generation pipeline
 * that discovers Zod schemas, converts them to JSON Schema, and generates SDK barrel exports.
 *
 * @remarks
 * This package is the core codegen engine for projectOS. It exposes the pipeline
 * runner and individual stage functions for programmatic use.
 */

import path from 'node:path';
import { type PipelineOptions, type PipelineResult, runPipeline } from './pipeline.js';

export { runPipeline, type PipelineOptions, type PipelineResult };
export { discover, type DiscoveredSchema } from './stages/discover.js';
export {
	generateJsonSchemas,
	type GeneratedJsonSchema,
} from './stages/json-schema.js';
export { generateSdkBarrel } from './stages/sdk-barrel.js';

// CLI entry point
const isDirectExecution =
	process.argv[1] &&
	path.resolve(process.argv[1]) === path.resolve(import.meta.dirname, '../dist/index.js');

if (isDirectExecution || process.argv.includes('--run')) {
	const rootDir = path.resolve(process.cwd());
	const stageArg = process.argv.find((a) => a.startsWith('--stage='));
	const stage = (stageArg?.split('=')[1] as PipelineOptions['stage']) ?? 'all';

	console.log(`[codegen] Running pipeline (stage: ${stage}) from ${rootDir}`);

	runPipeline({ rootDir, stage })
		.then((result) => {
			console.log(`[codegen] Done. ${result.schemas.length} schemas processed.`);
		})
		.catch((err) => {
			console.error('[codegen] Pipeline failed:', err);
			process.exit(1);
		});
}
