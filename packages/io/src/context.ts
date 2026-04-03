import { randomUUID } from 'node:crypto';

/**
 * A request-scoped context carrying an identifier, timing, and arbitrary metadata.
 *
 * @remarks
 * Use {@link createContext} to instantiate. The context tracks when it was
 * created, provides an elapsed-time helper, and holds a metadata map for
 * passing values through the call chain without parameter drilling.
 *
 * @see {@link createContext}
 */
export interface Context {
	/** The unique identifier for this context instance. */
	readonly id: string;
	/** A human-readable name describing the operation or scope. */
	readonly name: string;
	/** The timestamp when this context was created. */
	readonly startedAt: Date;
	/** A key-value store for arbitrary metadata carried through the context. */
	readonly metadata: Map<string, unknown>;
	/**
	 * Stores a value in the metadata map under the given key.
	 *
	 * @param key - The metadata key
	 * @param value - The value to store
	 */
	set(key: string, value: unknown): void;
	/**
	 * Retrieves a value from the metadata map by key.
	 *
	 * @typeParam T - The expected type of the stored value
	 * @param key - The metadata key to look up
	 * @returns The stored value cast to `T`, or `undefined` if not found
	 */
	get<T = unknown>(key: string): T | undefined;
	/**
	 * Returns the number of milliseconds elapsed since the context was created.
	 *
	 * @returns Elapsed time in milliseconds
	 */
	elapsed(): number;
}

/**
 * Creates a new Context with a unique ID, timestamp, and empty metadata map.
 *
 * @remarks
 * If no `id` is provided, a random UUID is generated. The returned context
 * records the creation time and provides helpers for metadata storage and
 * elapsed-time measurement.
 *
 * @example
 * ```typescript
 * const ctx = createContext('user-request', 'req-001');
 * ctx.set('userId', '123');
 * console.log(ctx.elapsed()); // ms since creation
 * ```
 *
 * @param name - A human-readable name for the context
 * @param id - An optional explicit ID; defaults to a random UUID
 * @returns A new Context instance
 */
export function createContext(name: string, id?: string): Context {
	const startedAt = new Date();
	const metadata = new Map<string, unknown>();

	return {
		id: id ?? randomUUID(),
		name,
		startedAt,
		metadata,
		set(key: string, value: unknown) {
			metadata.set(key, value);
		},
		get<T = unknown>(key: string): T | undefined {
			return metadata.get(key) as T | undefined;
		},
		elapsed(): number {
			return Date.now() - startedAt.getTime();
		},
	};
}
