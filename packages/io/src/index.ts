/**
 * Core IO primitives for the projectOS platform.
 *
 * @remarks
 * Provides a Result monad for exception-free error handling, structured
 * IOError types with machine-readable codes, environment detection,
 * structured logging via pino, typed configuration loading, request-scoped
 * contexts, and a unified IO facade that bundles them together.
 *
 * @packageDocumentation
 */

export {
	type Result,
	ok,
	err,
	isOk,
	isErr,
	unwrap,
	unwrapOr,
	mapResult,
	mapErr,
	flatMap,
	fromPromise,
} from './result.js';

export {
	type ErrorCodeValue,
	IOError,
	normalizeError,
	isErrorCode,
	notFound,
	validation,
	unauthorized,
	conflict,
} from './errors.js';

export { type Logger, type LogLevel, type LoggerOptions, createLogger } from './logger.js';

export { type ConfigOptions, loadConfig } from './config.js';

export { type Environment, detectEnv, isDev, isProd, isTest } from './env.js';

export { type Context, createContext } from './context.js';

export { type IO, type IOOptions, createIO } from './io.js';
