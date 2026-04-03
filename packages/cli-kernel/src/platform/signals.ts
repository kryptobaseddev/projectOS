/**
 * Async callback invoked when a termination signal is received.
 *
 * @remarks
 * The handler receives the signal name (e.g. `"SIGTERM"`) and should perform
 * cleanup before the process exits. It is guaranteed to run at most once even
 * if multiple signals arrive concurrently.
 */
export type ShutdownHandler = (signal: string) => Promise<void>;

/**
 * Install signal handlers for graceful shutdown.
 *
 * @remarks
 * Registers listeners for SIGTERM and SIGINT that delegate to the provided
 * handler. A guard flag ensures the handler runs only once even if multiple
 * signals arrive. On non-Windows platforms a SIGHUP listener is also installed
 * as a placeholder for future config-reload support.
 *
 * @example
 * ```typescript
 * const remove = installSignalHandlers(async (signal) => {
 *   console.log(`Received ${signal}, cleaning up...`);
 *   await cleanup();
 *   process.exit(0);
 * });
 * // Later, to remove the handlers:
 * remove();
 * ```
 *
 * @param handler - Async function called once when SIGTERM or SIGINT is received
 */
export function installSignalHandlers(handler: ShutdownHandler): () => void {
	let shutting = false;

	const onSignal = (signal: string) => {
		if (shutting) return;
		shutting = true;
		handler(signal).catch((e) => {
			console.error('[daemon] Shutdown error:', e);
			process.exit(1);
		});
	};

	const sigterm = () => onSignal('SIGTERM');
	const sigint = () => onSignal('SIGINT');

	process.on('SIGTERM', sigterm);
	process.on('SIGINT', sigint);

	// SIGHUP = reload config (not shutdown) — placeholder
	if (process.platform !== 'win32') {
		process.on('SIGHUP', () => {
			console.log('[daemon] SIGHUP received — config reload not yet implemented');
		});
	}

	return () => {
		process.removeListener('SIGTERM', sigterm);
		process.removeListener('SIGINT', sigint);
	};
}
