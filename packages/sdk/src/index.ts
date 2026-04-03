/**
 * @packageDocumentation
 * Unified public API for projectOS providing contracts, IO utilities, and generated validators.
 * This is the primary consumer-facing package that aggregates all contracts,
 * IO primitives, and generated SDK artifacts into a single import surface.
 */
export * from '@projectos/contracts';

// Re-export core IO utilities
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
} from '@projectos/io';

export {
	type IO,
	type IOOptions,
	createIO,
} from '@projectos/io';

export {
	IOError,
	normalizeError,
	isErrorCode,
	notFound,
	validation,
	unauthorized,
	conflict,
} from '@projectos/io';

export {
	type Logger,
	type LogLevel,
	createLogger,
} from '@projectos/io';

export {
	type Environment,
	detectEnv,
	isDev,
	isProd,
	isTest,
} from '@projectos/io';

export {
	type Context,
	createContext,
} from '@projectos/io';

export { loadConfig, type ConfigOptions } from '@projectos/io';
