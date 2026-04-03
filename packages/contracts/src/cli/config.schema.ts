import { z } from 'zod';

/**
 * Daemon configuration schema.
 *
 * @remarks
 * Zod object schema for daemon settings: `host` (default 127.0.0.1), `port` (default 9123),
 * `logLevel` (default info), and `gracePeriod` shutdown timeout in milliseconds (default 5000).
 * Part of the cli domain (v1.0.0).
 */
export const DaemonConfig = z
	.object({
		host: z.string().default('127.0.0.1').describe('Host address for daemon to bind'),
		port: z.number().int().min(1).max(65535).default(9123).describe('TCP port for daemon'),
		logLevel: z
			.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
			.default('info')
			.describe('Minimum log level'),
		gracePeriod: z
			.number()
			.int()
			.min(0)
			.default(5000)
			.describe('Shutdown grace period in milliseconds'),
	})
	.describe('Daemon configuration');

/**
 * Inferred TypeScript type for the DaemonConfig schema.
 *
 * @see {@link DaemonConfig}
 */
export type DaemonConfig = z.infer<typeof DaemonConfig>;

/**
 * CLI runtime configuration from global flags.
 *
 * @remarks
 * Zod object schema for CLI settings: `json` output mode, `quiet` suppression,
 * `verbose` debug output, `timeout` in milliseconds, and optional `socket` path.
 * Part of the cli domain (v1.0.0).
 */
export const CliConfig = z
	.object({
		json: z.boolean().default(false).describe('Machine-readable JSON output'),
		quiet: z.boolean().default(false).describe('Suppress non-essential output'),
		verbose: z.boolean().default(false).describe('Detailed output for debugging'),
		timeout: z.number().int().min(0).default(30000).describe('Request timeout in ms'),
		socket: z.string().optional().describe('Path or address of daemon socket'),
	})
	.describe('CLI runtime configuration from global flags');

/**
 * Inferred TypeScript type for the CliConfig schema.
 *
 * @see {@link CliConfig}
 */
export type CliConfig = z.infer<typeof CliConfig>;

/**
 * Internal schema map for the config module.
 *
 * @remarks
 * Used by the schema registry to discover and register all config schemas.
 */
export const __schemas = { DaemonConfig, CliConfig } as const;
