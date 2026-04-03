import { execFileSync } from 'node:child_process';
import { EXIT_CODES, createOutput } from '@projectos/cli-kernel';
import { defineCommand } from 'citty';

/**
 * CLI command that runs TypeScript type-checking on the project for compile errors.
 */
export const validateCommand = defineCommand({
	meta: {
		name: 'validate',
		description: 'Type-check the project for compile errors',
	},
	args: {
		json: { type: 'boolean', description: 'JSON output', default: false },
	},
	run({ args }) {
		const output = createOutput(!!args.json);

		try {
			output.info('Running type-check...');
			const result = execFileSync('npx', ['tsc', '--noEmit'], {
				encoding: 'utf-8',
				cwd: process.cwd(),
				timeout: 60000,
				stdio: ['pipe', 'pipe', 'pipe'],
			});
			output.success({ valid: true, output: result.trim() || 'No errors found' });
		} catch (e: any) {
			const stderr = (e.stderr as string) ?? '';
			const stdout = (e.stdout as string) ?? '';
			const combined = `${stdout}\n${stderr}`;
			const lines = combined.split('\n').filter(Boolean);
			const errors = lines.filter((l: string) => l.includes('error TS'));

			output.error('VALIDATION', `Type-check failed with ${errors.length} error(s)`, {
				errors: errors.slice(0, 20),
				total: errors.length,
				truncated: errors.length > 20,
			});
			output.exit(EXIT_CODES.VALIDATION);
		}
	},
});
