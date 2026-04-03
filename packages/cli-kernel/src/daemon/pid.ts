import fs from 'node:fs';
import path from 'node:path';
import { IOError, type Result, err, ok } from '@projectos/io';
import { isProcessRunning } from '../platform/process.js';

/**
 * Manages a PID file to ensure single-instance daemon execution.
 *
 * @remarks
 * The PID manager uses a filesystem lock file containing the daemon's process ID.
 * It detects stale PID files from previous crashes and cleans them up automatically.
 */
export interface PidManager {
	/** Acquire the PID lock, writing the current process ID to the PID file. */
	acquire(): Result<void, IOError>;
	/** Release the PID lock by deleting the PID file. */
	release(): void;
	/** Read the PID from the PID file, or return `null` if absent or unparseable. */
	read(): number | null;
	/** Check whether the PID file exists and the recorded process is still running. */
	isLocked(): boolean;
}

/**
 * Create a PID manager backed by the given file path.
 *
 * @remarks
 * The manager writes `process.pid` to the file on acquire and removes it on
 * release. If a stale PID file exists from a previous crash, acquire will
 * clean it up before writing the new PID.
 *
 * @example
 * ```typescript
 * const pid = createPidManager('/tmp/myapp/daemon.pid');
 * const result = pid.acquire();
 * if (result.ok) {
 *   // PID lock held
 *   pid.release();
 * }
 * ```
 *
 * @param pidFilePath - Absolute path to the PID lock file
 * @returns A new PidManager instance
 */
export function createPidManager(pidFilePath: string): PidManager {
	return {
		acquire(): Result<void, IOError> {
			const existing = this.read();
			if (existing !== null && isProcessRunning(existing)) {
				return err(
					new IOError('CONFLICT', `Daemon already running (PID ${existing})`, {
						context: { pid: existing, pidFile: pidFilePath },
					}),
				);
			}

			// Stale PID file — previous crash
			if (existing !== null) {
				try {
					fs.unlinkSync(pidFilePath);
				} catch {
					// ignore
				}
			}

			try {
				fs.mkdirSync(path.dirname(pidFilePath), { recursive: true });
				fs.writeFileSync(pidFilePath, String(process.pid));
				return ok(undefined);
			} catch (e) {
				return err(
					new IOError('IO_ERROR', 'Failed to write PID file', {
						cause: e instanceof Error ? e : new Error(String(e)),
						context: { pidFile: pidFilePath },
					}),
				);
			}
		},

		release(): void {
			try {
				fs.unlinkSync(pidFilePath);
			} catch {
				// ignore — file may already be gone
			}
		},

		read(): number | null {
			try {
				const content = fs.readFileSync(pidFilePath, 'utf-8').trim();
				const pid = Number.parseInt(content, 10);
				return Number.isNaN(pid) ? null : pid;
			} catch {
				return null;
			}
		},

		isLocked(): boolean {
			const pid = this.read();
			return pid !== null && isProcessRunning(pid);
		},
	};
}
