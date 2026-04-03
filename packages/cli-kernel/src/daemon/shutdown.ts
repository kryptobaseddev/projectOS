import type { Logger } from '@projectos/io';

/**
 * A named cleanup step executed during graceful shutdown.
 *
 * @remarks
 * Each step has a human-readable name (used in log output) and an async
 * function that performs the actual cleanup work.
 */
export type ShutdownStep = {
	/** Human-readable label for this shutdown step, shown in log output. */
	name: string;
	/** Async function that performs the cleanup work for this step. */
	fn: () => Promise<void>;
};

/**
 * Orchestrates an ordered sequence of shutdown steps.
 *
 * @remarks
 * Steps execute in LIFO order (last registered runs first) to mirror typical
 * resource-acquisition patterns. A forced-exit timeout acts as a safety net
 * to prevent the process from hanging indefinitely.
 */
export interface ShutdownController {
	/** Register a shutdown step to be executed during graceful shutdown. */
	register(step: ShutdownStep): void;
	/** Execute all registered steps in reverse order with a forced-exit timeout. */
	execute(logger: Logger): Promise<void>;
}

/**
 * Create a LIFO shutdown controller with a forced-exit timeout.
 *
 * @remarks
 * Steps execute in reverse registration order (last registered = first to run).
 * If the total shutdown time exceeds `forceTimeoutMs`, the process is forcibly
 * terminated via `process.exit(1)`.
 *
 * @example
 * ```typescript
 * const shutdown = createShutdownController(5000);
 * shutdown.register({ name: 'close DB', fn: async () => db.close() });
 * shutdown.register({ name: 'flush logs', fn: async () => logger.flush() });
 * await shutdown.execute(logger); // flush logs runs first, then close DB
 * ```
 *
 * @param forceTimeoutMs - Maximum milliseconds allowed for the entire shutdown sequence
 * @returns A new ShutdownController instance
 */
export function createShutdownController(forceTimeoutMs: number): ShutdownController {
	const steps: ShutdownStep[] = [];

	return {
		register(step: ShutdownStep): void {
			steps.push(step);
		},

		async execute(logger: Logger): Promise<void> {
			// Force exit after timeout
			const forceTimer = setTimeout(() => {
				logger.error('Forced shutdown after timeout');
				process.exit(1);
			}, forceTimeoutMs);

			// Execute in reverse order (LIFO)
			for (let i = steps.length - 1; i >= 0; i--) {
				const step = steps[i];
				try {
					logger.info(`Shutdown: ${step.name}`);
					await step.fn();
				} catch (e) {
					logger.error(`Shutdown step "${step.name}" failed`, {
						error: e instanceof Error ? e.message : String(e),
					});
				}
			}

			clearTimeout(forceTimer);
		},
	};
}
