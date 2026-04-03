/**
 * Structured error codes for categorizing IO operation failures.
 *
 * @remarks
 * Each code maps to a well-known failure category. Use {@link isErrorCode}
 * to test whether an unknown error matches a specific code, and the factory
 * functions ({@link notFound}, {@link validation}, {@link unauthorized},
 * {@link conflict}) to create pre-categorized errors.
 *
 * @see {@link IOError}
 * @see {@link isErrorCode}
 */
export type ErrorCodeValue =
	| 'UNKNOWN'
	| 'NOT_FOUND'
	| 'VALIDATION'
	| 'UNAUTHORIZED'
	| 'FORBIDDEN'
	| 'CONFLICT'
	| 'TIMEOUT'
	| 'IO_ERROR'
	| 'CONFIG_ERROR'
	| 'RATE_LIMITED';

/**
 * Structured error class that carries a machine-readable code and optional context.
 *
 * @remarks
 * IOError extends the native Error with a categorized `code`, an arbitrary
 * `context` map for diagnostic metadata, and optional `cause` chaining.
 * Prefer the factory helpers ({@link notFound}, {@link validation}, etc.)
 * for common error categories.
 *
 * @see {@link notFound}
 * @see {@link validation}
 * @see {@link unauthorized}
 * @see {@link conflict}
 *
 * @example
 * ```typescript
 * const error = new IOError('NOT_FOUND', 'User not found', {
 *   context: { userId: '123' },
 * });
 * console.log(error.code);    // 'NOT_FOUND'
 * console.log(error.context); // { userId: '123' }
 * ```
 */
export class IOError extends Error {
	/** The machine-readable error category code. */
	readonly code: ErrorCodeValue;
	/** Arbitrary diagnostic metadata attached to this error. */
	readonly context: Record<string, unknown>;
	/** The underlying error that caused this one, if any. */
	override readonly cause?: Error;

	/**
	 * Creates a new IOError with the given code, message, and optional metadata.
	 *
	 * @remarks
	 * The `cause` option enables error chaining so that the original failure
	 * is preserved for debugging while a higher-level code is surfaced.
	 *
	 * @param code - The error category code
	 * @param message - A human-readable description of the error
	 * @param options - Optional context and cause for the error
	 */
	constructor(
		code: ErrorCodeValue,
		message: string,
		options?: { context?: Record<string, unknown>; cause?: Error },
	) {
		super(message, { cause: options?.cause });
		this.name = 'IOError';
		this.code = code;
		this.context = options?.context ?? {};
		this.cause = options?.cause;
	}

	/**
	 * Serializes this error to a plain object suitable for JSON output.
	 *
	 * @remarks
	 * Includes the code, message, context, cause message, and a timestamp.
	 * Useful for structured logging and API error responses.
	 *
	 * @returns A plain object representation of this error
	 */
	toJSON(): Record<string, unknown> {
		return {
			code: this.code,
			message: this.message,
			context: this.context,
			cause: this.cause?.message,
			timestamp: new Date().toISOString(),
		};
	}
}

/**
 * Normalizes any thrown value into an IOError.
 *
 * @remarks
 * If the value is already an IOError it is returned as-is. If it is a plain
 * Error, it is wrapped with code `'UNKNOWN'` and the original set as `cause`.
 * All other values are coerced to a string message.
 *
 * @example
 * ```typescript
 * try {
 *   throw 'something went wrong';
 * } catch (e) {
 *   const ioErr = normalizeError(e);
 *   console.log(ioErr.code); // 'UNKNOWN'
 * }
 * ```
 *
 * @param err - The unknown value to normalize
 * @returns An IOError instance representing the original error
 */
export function normalizeError(err: unknown): IOError {
	if (err instanceof IOError) return err;
	if (err instanceof Error) {
		return new IOError('UNKNOWN', err.message, { cause: err });
	}
	return new IOError('UNKNOWN', String(err));
}

/**
 * Checks whether an unknown value is an IOError with a specific code.
 *
 * @remarks
 * Combines an `instanceof` check with a code comparison in a single call.
 * Useful in catch blocks to branch on error category without manual casting.
 *
 * @example
 * ```typescript
 * try {
 *   await loadUser(id);
 * } catch (e) {
 *   if (isErrorCode(e, 'NOT_FOUND')) {
 *     return null;
 *   }
 *   throw e;
 * }
 * ```
 *
 * @param err - The value to check
 * @param code - The error code to compare against
 * @returns `true` if `err` is an IOError whose code matches
 */
export function isErrorCode(err: unknown, code: ErrorCodeValue): boolean {
	return err instanceof IOError && err.code === code;
}

/**
 * Creates an IOError with code `'NOT_FOUND'`.
 *
 * @remarks
 * Convenience factory for the common case of a missing resource.
 * The optional context can carry identifiers or search criteria.
 *
 * @example
 * ```typescript
 * throw notFound('User not found', { userId: '123' });
 * ```
 *
 * @param message - A human-readable description of what was not found
 * @param context - Optional diagnostic metadata
 * @returns An IOError with code `'NOT_FOUND'`
 */
export function notFound(message: string, context?: Record<string, unknown>): IOError {
	return new IOError('NOT_FOUND', message, { context });
}

/**
 * Creates an IOError with code `'VALIDATION'`.
 *
 * @remarks
 * Convenience factory for input validation failures.
 * The optional context can carry the invalid fields or values.
 *
 * @example
 * ```typescript
 * throw validation('Email is required', { field: 'email' });
 * ```
 *
 * @param message - A human-readable description of the validation failure
 * @param context - Optional diagnostic metadata
 * @returns An IOError with code `'VALIDATION'`
 */
export function validation(message: string, context?: Record<string, unknown>): IOError {
	return new IOError('VALIDATION', message, { context });
}

/**
 * Creates an IOError with code `'UNAUTHORIZED'`.
 *
 * @remarks
 * Convenience factory for authentication or authorization failures.
 * The optional context can carry the attempted action or resource.
 *
 * @example
 * ```typescript
 * throw unauthorized('Invalid token', { endpoint: '/api/admin' });
 * ```
 *
 * @param message - A human-readable description of the authorization failure
 * @param context - Optional diagnostic metadata
 * @returns An IOError with code `'UNAUTHORIZED'`
 */
export function unauthorized(message: string, context?: Record<string, unknown>): IOError {
	return new IOError('UNAUTHORIZED', message, { context });
}

/**
 * Creates an IOError with code `'CONFLICT'`.
 *
 * @remarks
 * Convenience factory for state conflict errors such as duplicate keys
 * or optimistic concurrency violations. The optional context can carry
 * the conflicting identifiers.
 *
 * @example
 * ```typescript
 * throw conflict('Username already taken', { username: 'alice' });
 * ```
 *
 * @param message - A human-readable description of the conflict
 * @param context - Optional diagnostic metadata
 * @returns An IOError with code `'CONFLICT'`
 */
export function conflict(message: string, context?: Record<string, unknown>): IOError {
	return new IOError('CONFLICT', message, { context });
}
