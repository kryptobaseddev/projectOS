import type { Context } from './context.js';
import { createContext } from './context.js';
import { type Environment, detectEnv } from './env.js';
import { type Logger, type LoggerOptions, createLogger } from './logger.js';

/**
 * The top-level IO facade providing logging, environment detection, and context creation.
 *
 * @remarks
 * Obtain an instance via {@link createIO}. The IO object bundles a configured
 * logger, the detected environment, and a factory for request-scoped contexts.
 *
 * @see {@link createIO}
 */
export interface IO {
	/** The structured logger instance configured for the current environment. */
	readonly logger: Logger;
	/** The detected or explicitly set runtime environment. */
	readonly env: Environment;
	/**
	 * Creates a new request-scoped Context with the given name.
	 *
	 * @param name - A human-readable name for the context
	 * @returns A new Context instance
	 */
	createContext(name: string): Context;
}

/**
 * Configuration options for creating an IO instance.
 *
 * @remarks
 * All fields are optional. When omitted, the environment is auto-detected
 * and the logger is configured with environment-appropriate defaults.
 */
export interface IOOptions {
	/**
	 * A name to identify this IO instance in log output.
	 *
	 * @defaultValue `undefined`
	 */
	name?: string;
	/**
	 * Logger configuration overrides.
	 *
	 * @defaultValue Derived from the detected environment
	 */
	logger?: LoggerOptions;
	/**
	 * An explicit environment to use instead of auto-detecting from `NODE_ENV`.
	 *
	 * @defaultValue Auto-detected via {@link detectEnv}
	 */
	env?: Environment;
}

/**
 * Creates a fully configured IO instance with logging, environment, and context support.
 *
 * @remarks
 * Auto-detects the environment when not explicitly provided, then configures
 * the logger with environment-appropriate defaults: `'info'` level in production,
 * `'debug'` with pretty-printing in development. Logger options can be
 * overridden via `options.logger`.
 *
 * @example
 * ```typescript
 * const io = createIO({ name: 'my-service' });
 * io.logger.info('Started', { env: io.env });
 * const ctx = io.createContext('request');
 * ```
 *
 * @param options - Configuration options for the IO instance
 * @returns A fully configured IO instance
 */
export function createIO(options: IOOptions = {}): IO {
	const env = options.env ?? detectEnv();
	const logger = createLogger({
		name: options.name,
		level: env === 'production' ? 'info' : 'debug',
		pretty: env === 'development',
		...options.logger,
	});

	return {
		logger,
		env,
		createContext(name: string): Context {
			return createContext(name);
		},
	};
}
