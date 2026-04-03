import { fork } from 'node:child_process';
import fs from 'node:fs';
import { IOError, type Result, err, ok } from '@projectos/io';

/**
 * Fork the current script as a detached background daemon.
 *
 * @remarks
 * Spawns a child process via `node:child_process.fork` in detached mode so it
 * survives the parent exiting. The child's stdout/stderr are redirected to a log
 * file when provided, or discarded otherwise.
 *
 * @example
 * ```typescript
 * const result = daemonize('./server.js', ['--port', '3000']);
 * if (result.ok) {
 *   console.log(`Daemon started with PID ${result.value}`);
 * }
 * ```
 *
 * @param scriptPath - Absolute path to the Node.js script to fork
 * @param args - CLI arguments forwarded to the child process
 * @param logPath - Optional file path for stdout/stderr redirection
 * @returns The child process PID on success, or an IOError on failure
 */
export function daemonize(
	scriptPath: string,
	args: string[],
	logPath?: string,
): Result<number, IOError> {
	try {
		const logFd = logPath ? fs.openSync(logPath, 'a') : 'ignore';

		const child = fork(scriptPath, args, {
			detached: true,
			stdio: ['ignore', logFd, logFd, 'ipc'],
			env: { ...process.env },
			...(process.platform === 'win32' ? { windowsHide: true } : {}),
		});

		if (!child.pid) {
			return err(new IOError('IO_ERROR', 'Failed to fork daemon process'));
		}

		child.disconnect();
		child.unref();

		return ok(child.pid);
	} catch (e) {
		return err(
			new IOError('IO_ERROR', 'Failed to daemonize', {
				cause: e instanceof Error ? e : new Error(String(e)),
			}),
		);
	}
}

/**
 * Check if a process is running via signal-0.
 *
 * @remarks
 * Sends signal 0 to the given PID which checks for process existence without
 * actually delivering a signal. Returns false if the process does not exist or
 * the caller lacks permission.
 *
 * @example
 * ```typescript
 * if (isProcessRunning(1234)) {
 *   console.log('Process is alive');
 * }
 * ```
 *
 * @param pid - Process ID to check
 * @returns `true` if the process exists and is reachable, `false` otherwise
 */
export function isProcessRunning(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}

/**
 * Send a signal to a process.
 *
 * @remarks
 * Wraps `process.kill` in a Result type so callers can handle failures without
 * try/catch. Defaults to SIGTERM when no signal is specified.
 *
 * @example
 * ```typescript
 * const result = killProcess(1234, 'SIGINT');
 * if (!result.ok) {
 *   console.error(result.error.message);
 * }
 * ```
 *
 * @param pid - Process ID to signal
 * @param signal - POSIX signal name to send
 * @returns Void on success, or an IOError if the signal could not be delivered
 */
export function killProcess(
	pid: number,
	signal: NodeJS.Signals = 'SIGTERM',
): Result<void, IOError> {
	try {
		process.kill(pid, signal);
		return ok(undefined);
	} catch (e) {
		return err(
			new IOError('IO_ERROR', `Failed to send ${signal} to PID ${pid}`, {
				cause: e instanceof Error ? e : new Error(String(e)),
			}),
		);
	}
}
