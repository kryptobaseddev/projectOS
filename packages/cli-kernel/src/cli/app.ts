import { DaemonConfig } from '@projectos/contracts';
import { defineCommand } from 'citty';
import type { z } from 'zod';
import { createDaemon } from '../daemon/daemon.js';
import type { Service } from '../service/types.js';
import { sendCommand } from '../transport/client.js';
import { EXIT_CODES, createOutput } from './output.js';

/**
 * Configuration options for assembling a CLI application.
 *
 * @remarks
 * Provides the application identity (name, version, description), optional
 * extra subcommands, services to manage, and default daemon configuration
 * overrides.
 */
export interface CliAppOptions {
	/** Application name used in help text and daemon path resolution. */
	name: string;
	/** Semantic version string displayed by the `version` subcommand. */
	version: string;
	/** Human-readable description shown in CLI help output. */
	description: string;
	/**
	 * Additional subcommands to register alongside built-in daemon commands.
	 *
	 * @defaultValue `undefined` (no extra commands)
	 */
	commands?: Record<string, any>;
	/**
	 * Services to register with the daemon for lifecycle management.
	 *
	 * @defaultValue `undefined` (no services)
	 */
	services?: Service[];
	/**
	 * Partial daemon config overrides merged with schema defaults.
	 *
	 * @defaultValue `undefined` (use schema defaults)
	 */
	defaultConfig?: Partial<z.infer<typeof DaemonConfig>>;
}

/**
 * Assemble a full CLI application with built-in daemon/service subcommands
 * plus user-provided domain commands.
 *
 * @remarks
 * Creates a Citty root command with `daemon start|stop|status` and `version`
 * subcommands built in. Additional user-defined commands are merged into the
 * top-level subcommand map. The daemon config is parsed from the provided
 * defaults merged with the `DaemonConfig` Zod schema.
 *
 * @example
 * ```typescript
 * const opts: CliAppOptions = { name: 'myapp', version: pkg.version, description: 'My CLI tool' };
 * const app = createCliApp(opts);
 * runMain(app);
 * ```
 *
 * @param options - Application identity, commands, services, and config
 * @returns A Citty root CommandDef ready for `runMain`
 */
export function createCliApp(options: CliAppOptions) {
	const config = DaemonConfig.parse(options.defaultConfig ?? {});

	const daemonCommands = {
		start: defineCommand({
			meta: { name: 'start', description: 'Start the daemon in foreground' },
			args: {
				port: { type: 'string', description: 'Override daemon port' },
				json: { type: 'boolean', description: 'JSON output', default: false },
			},
			async run({ args }) {
				const output = createOutput(!!args.json);
				const daemonConfig = DaemonConfig.parse({
					...config,
					...(args.port ? { port: Number.parseInt(args.port as string, 10) } : {}),
				});

				const daemon = createDaemon({
					name: options.name,
					config: daemonConfig,
					services: options.services ?? [],
				});

				const result = await daemon.start();
				if (!result.ok) {
					output.error(result.error.code, result.error.message, result.error.context);
					output.exit(EXIT_CODES.ERROR);
				}

				output.info(`${options.name} daemon running on ${daemonConfig.host}:${daemonConfig.port}`);

				// Keep process alive
				await new Promise(() => {});
			},
		}),

		stop: defineCommand({
			meta: { name: 'stop', description: 'Stop the running daemon' },
			args: {
				port: { type: 'string', description: 'Daemon port to connect to' },
				json: { type: 'boolean', description: 'JSON output', default: false },
			},
			async run({ args }) {
				const output = createOutput(!!args.json);
				const port = args.port ? Number.parseInt(args.port as string, 10) : config.port;
				const result = await sendCommand(config.host, port, 'daemon.shutdown', {});
				if (result.ok) {
					output.success({ stopped: true });
				} else {
					output.error(result.error.code, result.error.message, result.error.context);
					output.exit(EXIT_CODES.DAEMON_NOT_RUNNING);
				}
			},
		}),

		status: defineCommand({
			meta: { name: 'status', description: 'Check daemon health' },
			args: {
				port: { type: 'string', description: 'Daemon port to connect to' },
				json: { type: 'boolean', description: 'JSON output', default: false },
			},
			async run({ args }) {
				const output = createOutput(!!args.json);
				const port = args.port ? Number.parseInt(args.port as string, 10) : config.port;
				const result = await sendCommand(config.host, port, 'daemon.health', {});
				if (result.ok) {
					output.success(result.value);
				} else {
					output.error(result.error.code, result.error.message, {
						...result.error.context,
						suggestion: `Start the daemon with: ${options.name} daemon start`,
					});
					output.exit(EXIT_CODES.DAEMON_NOT_RUNNING);
				}
			},
		}),
	};

	const versionCommand = defineCommand({
		meta: { name: 'version', description: 'Print version' },
		args: { json: { type: 'boolean', description: 'JSON output', default: false } },
		run({ args }) {
			const output = createOutput(!!args.json);
			output.success({ name: options.name, version: options.version });
		},
	});

	return defineCommand({
		meta: {
			name: options.name,
			version: options.version,
			description: options.description,
		},
		subCommands: {
			daemon: defineCommand({
				meta: { name: 'daemon', description: 'Manage the background daemon' },
				subCommands: daemonCommands,
			}),
			version: versionCommand,
			...options.commands,
		},
	});
}
