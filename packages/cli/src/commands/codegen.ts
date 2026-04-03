import path from 'node:path';
import { EXIT_CODES, createOutput, sendCommand } from '@projectos/cli-kernel';
import { isProcessRunning } from '@projectos/cli-kernel';
import { runPipeline } from '@projectos/codegen';
import { defineCommand } from 'citty';

/**
 * CLI command that runs the codegen pipeline to convert Zod schemas to JSON Schema and SDK barrel exports.
 */
export const codegenCommand = defineCommand({
	meta: {
		name: 'codegen',
		description: 'Run the codegen pipeline (Zod -> JSON Schema -> SDK)',
	},
	args: {
		stage: {
			type: 'string',
			description: 'Run a specific stage (discover | json-schema | sdk-barrel | all)',
			default: 'all',
		},
		json: { type: 'boolean', description: 'JSON output', default: false },
	},
	async run({ args }) {
		const output = createOutput(!!args.json);
		const rootDir = path.resolve(process.cwd());
		const stage = (args.stage as 'all' | 'discover' | 'json-schema' | 'sdk-barrel') ?? 'all';

		try {
			output.info(`Running codegen pipeline (stage: ${stage})...`);
			const result = await runPipeline({ rootDir, stage });
			output.success({
				schemas: result.schemas.length,
				jsonSchemas: result.jsonSchemas.length,
				sdkBarrelPath: result.sdkBarrelPath,
			});
		} catch (e) {
			output.error('IO_ERROR', `Codegen failed: ${e instanceof Error ? e.message : String(e)}`);
			output.exit(EXIT_CODES.ERROR);
		}
	},
});
