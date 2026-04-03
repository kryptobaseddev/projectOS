import pino from 'pino';

/**
 * Severity levels for log messages, ordered from most to least verbose.
 *
 * @remarks
 * Maps directly to pino log levels. Use `'trace'` or `'debug'` during
 * development and `'info'` or higher in production to control verbosity.
 */
export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal';

/**
 * Structured logging interface with level methods and child logger support.
 *
 * @remarks
 * All methods accept an optional context map that is merged into the
 * structured log entry. Use {@link createLogger} to obtain an instance
 * backed by pino.
 *
 * @see {@link createLogger}
 */
export interface Logger {
	/**
	 * Logs a message at the `trace` level.
	 *
	 * @param msg - The log message
	 * @param context - Optional structured metadata
	 */
	trace(msg: string, context?: Record<string, unknown>): void;
	/**
	 * Logs a message at the `debug` level.
	 *
	 * @param msg - The log message
	 * @param context - Optional structured metadata
	 */
	debug(msg: string, context?: Record<string, unknown>): void;
	/**
	 * Logs a message at the `info` level.
	 *
	 * @param msg - The log message
	 * @param context - Optional structured metadata
	 */
	info(msg: string, context?: Record<string, unknown>): void;
	/**
	 * Logs a message at the `warn` level.
	 *
	 * @param msg - The log message
	 * @param context - Optional structured metadata
	 */
	warn(msg: string, context?: Record<string, unknown>): void;
	/**
	 * Logs a message at the `error` level.
	 *
	 * @param msg - The log message
	 * @param context - Optional structured metadata
	 */
	error(msg: string, context?: Record<string, unknown>): void;
	/**
	 * Logs a message at the `fatal` level.
	 *
	 * @param msg - The log message
	 * @param context - Optional structured metadata
	 */
	fatal(msg: string, context?: Record<string, unknown>): void;
	/**
	 * Creates a child logger with additional bound context fields.
	 *
	 * @param bindings - Key-value pairs to include in every log entry from the child
	 * @returns A new Logger instance with the bindings applied
	 */
	child(bindings: Record<string, unknown>): Logger;
}

/**
 * Configuration options for creating a Logger instance.
 *
 * @remarks
 * All fields are optional and fall back to sensible defaults when omitted.
 */
export interface LoggerOptions {
	/**
	 * The minimum log level to emit.
	 *
	 * @defaultValue `'info'`
	 */
	level?: LogLevel;
	/**
	 * A name to include in each log entry for identification.
	 *
	 * @defaultValue `undefined`
	 */
	name?: string;
	/**
	 * Whether to enable pretty-printed, colorized output for development.
	 *
	 * @defaultValue `false`
	 */
	pretty?: boolean;
}

/**
 * Creates a structured Logger backed by pino.
 *
 * @remarks
 * Configures pino with the provided options and wraps it in the
 * {@link Logger} interface. When `pretty` is enabled, output is
 * formatted via `pino-pretty` with colorization for terminal readability.
 *
 * @see {@link Logger}
 * @see {@link LoggerOptions}
 *
 * @example
 * ```typescript
 * const opts: LoggerOptions = { name: 'app', level: 'debug', pretty: true };
 * const logger = createLogger(opts);
 * logger.info('Server started', { port: 3000 });
 * ```
 *
 * @param options - Configuration options for the logger
 * @returns A Logger instance ready for use
 */
export function createLogger(options: LoggerOptions = {}): Logger {
	const pinoLogger = pino({
		name: options.name,
		level: options.level ?? 'info',
		transport: options.pretty ? { target: 'pino-pretty', options: { colorize: true } } : undefined,
	});

	return wrapPino(pinoLogger);
}

function wrapPino(p: pino.Logger): Logger {
	return {
		trace: (msg, ctx) => (ctx ? p.trace(ctx, msg) : p.trace(msg)),
		debug: (msg, ctx) => (ctx ? p.debug(ctx, msg) : p.debug(msg)),
		info: (msg, ctx) => (ctx ? p.info(ctx, msg) : p.info(msg)),
		warn: (msg, ctx) => (ctx ? p.warn(ctx, msg) : p.warn(msg)),
		error: (msg, ctx) => (ctx ? p.error(ctx, msg) : p.error(msg)),
		fatal: (msg, ctx) => (ctx ? p.fatal(ctx, msg) : p.fatal(msg)),
		child: (bindings) => wrapPino(p.child(bindings)),
	};
}
