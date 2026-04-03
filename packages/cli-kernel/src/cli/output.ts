import { EXIT_CODES, type ExitCode } from './exit-codes.js';

/**
 * Dual-mode output handler for CLI commands.
 *
 * @remarks
 * Provides methods that emit either structured JSON (for `--json` mode) or
 * human-readable text to stdout/stderr depending on the active output mode.
 */
export interface OutputHandler {
	/** Write a success result to stdout (JSON or formatted text). */
	success(data: unknown): void;
	/** Write an error with code, message, and optional context to stdout/stderr. */
	error(code: string, message: string, context?: Record<string, unknown>): void;
	/** Write an informational message to stderr (suppressed in JSON mode). */
	info(message: string): void;
	/** Terminate the process with the given exit code. */
	exit(code: ExitCode): never;
}

/**
 * Create a dual-mode output handler.
 *
 * @remarks
 * When `jsonMode` is true, all output is emitted as single-line JSON objects to
 * stdout. When false, success data is printed as formatted text to stdout and
 * errors/info go to stderr.
 *
 * @example
 * ```typescript
 * const output = createOutput(false);
 * output.success({ status: 'ok' });
 * output.info('Operation complete');
 * ```
 *
 * @param jsonMode - When `true`, emit structured JSON; when `false`, emit human-readable text
 * @returns An OutputHandler configured for the specified mode
 */
export function createOutput(jsonMode: boolean): OutputHandler {
	return {
		success(data: unknown): void {
			if (jsonMode) {
				process.stdout.write(`${JSON.stringify({ ok: true, result: data })}\n`);
			} else {
				if (typeof data === 'string') {
					console.log(data);
				} else {
					console.log(JSON.stringify(data, null, 2));
				}
			}
		},

		error(code: string, message: string, context?: Record<string, unknown>): void {
			if (jsonMode) {
				process.stdout.write(
					`${JSON.stringify({ ok: false, error: { code, message, context } })}\n`,
				);
			} else {
				console.error(`Error [${code}]: ${message}`);
				if (context) {
					for (const [key, value] of Object.entries(context)) {
						console.error(`  ${key}: ${value}`);
					}
				}
			}
		},

		info(message: string): void {
			if (!jsonMode) {
				console.error(message);
			}
		},

		exit(code: ExitCode): never {
			process.exit(code);
		},
	};
}

export { EXIT_CODES };
