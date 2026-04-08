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

export { runPipeline, type PipelineOptions, type PipelineResult } from './pipeline.js';
export { discover, type DiscoveredSchema } from './stages/discover.js';
export {
	generateJsonSchemas,
	type GeneratedJsonSchema,
} from './stages/json-schema.js';
export { generateSdkBarrel } from './stages/sdk-barrel.js';
