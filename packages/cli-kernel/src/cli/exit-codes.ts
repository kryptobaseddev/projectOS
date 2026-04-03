/**
 * Standard process exit codes used across CLI commands.
 *
 * @remarks
 * Maps semantic exit reasons to numeric codes for consistent error reporting.
 * Exit code 0 indicates success; non-zero codes indicate specific failure modes.
 */
export const EXIT_CODES = {
	SUCCESS: 0,
	ERROR: 1,
	VALIDATION: 2,
	DAEMON_NOT_RUNNING: 3,
	CONNECTION_TIMEOUT: 4,
	SERVICE_ERROR: 5,
	COMMAND_NOT_FOUND: 127,
} as const;

/**
 * Union type of all valid process exit code values.
 *
 * @remarks
 * Derived from the `EXIT_CODES` constant to ensure type safety when
 * passing exit codes to `process.exit` or `OutputHandler.exit`.
 *
 * @see {@link EXIT_CODES}
 */
export type ExitCode = (typeof EXIT_CODES)[keyof typeof EXIT_CODES];
