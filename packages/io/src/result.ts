/**
 * Functional Result type for error handling without exceptions.
 *
 * @remarks
 * All business logic should return `Result\<T, E\>` instead of throwing.
 * This module provides a complete set of combinators for working with
 * Result values in a functional style.
 *
 * @example
 * ```typescript
 * import { ok, err, isOk, unwrapOr, mapResult } from '@projectos/io';
 *
 * const result = ok(42);
 * if (isOk(result)) {
 *   console.log(result.value); // 42
 * }
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type, defaults to Error
 */

/**
 * A discriminated union representing either a successful value or an error.
 *
 * @remarks
 * Use the `ok` and `err` constructor functions to create Result values,
 * and the provided combinators (`isOk`, `isErr`, `unwrap`, `mapResult`, etc.)
 * to work with them. The `ok` field acts as the discriminant for type narrowing.
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type, defaults to Error
 */
export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

/**
 * Creates a successful Result containing the given value.
 *
 * @remarks
 * This is the primary constructor for the success case of a Result.
 * The returned Result has `ok: true` and carries the provided value.
 *
 * @example
 * ```typescript
 * const result = ok(42);
 * // => { ok: true, value: 42 }
 * ```
 *
 * @typeParam T - The type of the success value
 * @param value - The success value to wrap
 * @returns A Result in the success state containing the value
 */
export function ok<T>(value: T): Result<T, never> {
	return { ok: true, value };
}

/**
 * Creates a failed Result containing the given error.
 *
 * @remarks
 * This is the primary constructor for the error case of a Result.
 * The returned Result has `ok: false` and carries the provided error.
 *
 * @example
 * ```typescript
 * const result = err(new Error('not found'));
 * // => { ok: false, error: Error('not found') }
 * ```
 *
 * @typeParam E - The type of the error value
 * @param error - The error value to wrap
 * @returns A Result in the error state containing the error
 */
export function err<E>(error: E): Result<never, E> {
	return { ok: false, error };
}

/**
 * Type guard that checks whether a Result is in the success state.
 *
 * @remarks
 * Narrows the Result type to the success variant, allowing direct access
 * to `result.value` within the guarded branch.
 *
 * @example
 * ```typescript
 * const result = ok(42);
 * if (isOk(result)) {
 *   console.log(result.value); // 42
 * }
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type
 * @param result - The Result to check
 * @returns `true` if the Result is a success, narrowing the type accordingly
 */
export function isOk<T, E>(result: Result<T, E>): result is { ok: true; value: T } {
	return result.ok;
}

/**
 * Type guard that checks whether a Result is in the error state.
 *
 * @remarks
 * Narrows the Result type to the error variant, allowing direct access
 * to `result.error` within the guarded branch.
 *
 * @example
 * ```typescript
 * const result = err(new Error('fail'));
 * if (isErr(result)) {
 *   console.log(result.error.message); // 'fail'
 * }
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type
 * @param result - The Result to check
 * @returns `true` if the Result is an error, narrowing the type accordingly
 */
export function isErr<T, E>(result: Result<T, E>): result is { ok: false; error: E } {
	return !result.ok;
}

/**
 * Extracts the success value from a Result, throwing if it is an error.
 *
 * @remarks
 * This is an escape hatch for when you are certain a Result is successful.
 * If the Result is an error, the error is thrown directly when it is an
 * Error instance, or wrapped in a new Error otherwise. Prefer `unwrapOr`
 * or pattern matching via `isOk`/`isErr` for safer handling.
 *
 * @example
 * ```typescript
 * const value = unwrap(ok(42)); // 42
 * unwrap(err(new Error('boom'))); // throws Error('boom')
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type
 * @param result - The Result to unwrap
 * @returns The success value
 */
export function unwrap<T, E>(result: Result<T, E>): T {
	if (result.ok) return result.value;
	throw result.error instanceof Error ? result.error : new Error(String(result.error));
}

/**
 * Extracts the success value from a Result, returning a fallback if it is an error.
 *
 * @remarks
 * Provides a safe way to extract a value without risk of throwing.
 * If the Result is successful, the contained value is returned;
 * otherwise the provided fallback value is returned.
 *
 * @example
 * ```typescript
 * unwrapOr(ok(42), 0);  // 42
 * unwrapOr(err(new Error('fail')), 0);  // 0
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type
 * @param result - The Result to unwrap
 * @param fallback - The value to return if the Result is an error
 * @returns The success value or the fallback
 */
export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
	return result.ok ? result.value : fallback;
}

/**
 * Transforms the success value of a Result using the provided function.
 *
 * @remarks
 * If the Result is successful, applies `fn` to the contained value and
 * wraps the output in a new success Result. If the Result is an error,
 * it is returned unchanged. This is the functor `map` operation for Result.
 *
 * @example
 * ```typescript
 * const doubled = mapResult(ok(21), (v) => v * 2);
 * // => { ok: true, value: 42 }
 * ```
 *
 * @typeParam T - The original success value type
 * @typeParam U - The transformed success value type
 * @typeParam E - The error type
 * @param result - The Result to transform
 * @param fn - The function to apply to the success value
 * @returns A new Result with the transformed value, or the original error
 */
export function mapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
	if (result.ok) return ok(fn(result.value));
	return result;
}

/**
 * Transforms the error value of a Result using the provided function.
 *
 * @remarks
 * If the Result is an error, applies `fn` to the contained error and
 * wraps the output in a new error Result. If the Result is successful,
 * it is returned unchanged. Useful for converting between error types.
 *
 * @example
 * ```typescript
 * const mapped = mapErr(err('not found'), (msg) => new Error(msg));
 * // => { ok: false, error: Error('not found') }
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The original error type
 * @typeParam F - The transformed error type
 * @param result - The Result to transform
 * @param fn - The function to apply to the error value
 * @returns A new Result with the transformed error, or the original success
 */
export function mapErr<T, E, F>(result: Result<T, E>, fn: (error: E) => F): Result<T, F> {
	if (!result.ok) return err(fn(result.error));
	return result;
}

/**
 * Chains a Result-producing function onto a successful Result.
 *
 * @remarks
 * If the Result is successful, applies `fn` to the contained value and
 * returns the resulting Result directly (without double-wrapping).
 * If the Result is an error, it is returned unchanged. This is the
 * monadic `bind` / `flatMap` operation for Result.
 *
 * @example
 * ```typescript
 * const parsed = flatMap(ok('42'), (s) => {
 *   const n = Number(s);
 *   return isNaN(n) ? err(new Error('NaN')) : ok(n);
 * });
 * // => { ok: true, value: 42 }
 * ```
 *
 * @typeParam T - The original success value type
 * @typeParam U - The new success value type
 * @typeParam E - The error type
 * @param result - The Result to chain from
 * @param fn - The function that produces the next Result
 * @returns The Result produced by `fn`, or the original error
 */
export function flatMap<T, U, E>(
	result: Result<T, E>,
	fn: (value: T) => Result<U, E>,
): Result<U, E> {
	if (result.ok) return fn(result.value);
	return result;
}

/**
 * Converts a Promise into a Result, catching any rejection as an error.
 *
 * @remarks
 * Awaits the given promise and wraps its resolved value in a success Result.
 * If the promise rejects, the rejection reason is caught and wrapped in an
 * error Result. Non-Error rejection reasons are coerced to Error via `String()`.
 *
 * @example
 * ```typescript
 * const result = await fromPromise(fetch('/api/data'));
 * if (isOk(result)) {
 *   console.log(result.value);
 * }
 * ```
 *
 * @typeParam T - The type the promise resolves to
 * @param promise - The promise to convert
 * @returns A promise that resolves to a Result wrapping the outcome
 */
export async function fromPromise<T>(promise: Promise<T>): Promise<Result<T, Error>> {
	try {
		return ok(await promise);
	} catch (e) {
		return err(e instanceof Error ? e : new Error(String(e)));
	}
}
