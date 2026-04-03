import { EXIT_CODES, createDaemon, createOutput } from '@projectos/cli-kernel';
import { DaemonConfig } from '@projectos/contracts';
import { defineCommand } from 'citty';

/**
 * CLI command that starts the projectOS development daemon in the foreground.
 */
export const devCommand = defineCommand({
	meta: {
		name: 'dev',
		description: 'Start the daemon in foreground with codegen and validation services',
	},
	args: {
		port: { type: 'string', description: 'Override daemon port' },
		json: { type: 'boolean', description: 'JSON output', default: false },
	},
	async run({ args }) {
		const output = createOutput(!!args.json);

		const config = DaemonConfig.parse({
			...(args.port ? { port: Number.parseInt(args.port as string, 10) } : {}),
		});

		const daemon = createDaemon({
			name: 'pos',
			config,
			services: [],
		});

		const result = await daemon.start();
		if (!result.ok) {
			output.error(result.error.code, result.error.message, result.error.context);
			output.exit(EXIT_CODES.ERROR);
		}

		output.info(`pos dev daemon running on ${config.host}:${config.port}`);
		output.info('Press Ctrl+C to stop.');

		// Keep alive until signal
		await new Promise(() => {});
	},
});
