import { randomUUID } from 'node:crypto';
import net from 'node:net';
import type { IpcResponse as IpcResponseType } from '@projectos/contracts';
import { IOError, type Result, err, ok } from '@projectos/io';
import { MSG_REQUEST, MSG_RESPONSE, createFrameReader, encodeMessage } from './framing.js';

/**
 * Send a command to the daemon via TCP and wait for the response.
 *
 * @remarks
 * Opens a TCP connection to the daemon, sends a framed request, and waits for
 * the matching response (correlated by request ID). The connection is closed
 * automatically after receiving the response or hitting the timeout.
 *
 * @example
 * ```typescript
 * const result = await sendCommand('127.0.0.1', 9000, 'daemon.health', {}, 5000);
 * if (result.ok) {
 *   console.log(result.value);
 * }
 * ```
 *
 * @param host - Hostname or IP address of the daemon
 * @param port - TCP port the daemon is listening on
 * @param command - Dot-delimited command path to invoke
 * @param params - Key-value parameters to pass with the command
 * @param timeout - Maximum milliseconds to wait for a response
 * @returns The command result on success, or an IOError on failure or timeout
 */
export function sendCommand(
	host: string,
	port: number,
	command: string,
	params: Record<string, unknown> = {},
	timeout = 30000,
): Promise<Result<unknown, IOError>> {
	return new Promise((resolve) => {
		const id = randomUUID();
		const reader = createFrameReader();

		const timer = setTimeout(() => {
			socket.destroy();
			resolve(err(new IOError('TIMEOUT', `Command "${command}" timed out after ${timeout}ms`)));
		}, timeout);

		const socket = net.createConnection({ host, port }, () => {
			const request = {
				id,
				command,
				params,
				timestamp: new Date().toISOString(),
			};
			socket.write(encodeMessage(MSG_REQUEST, request));
		});

		socket.on('data', (chunk) => {
			const frames = reader.push(chunk);
			for (const frame of frames) {
				if (frame.type !== MSG_RESPONSE) continue;
				const response = frame.payload as IpcResponseType;
				if (response.id !== id) continue;

				clearTimeout(timer);
				socket.end();

				if (response.ok) {
					resolve(ok(response.result));
				} else {
					resolve(
						err(
							new IOError(
								(response.error?.code as any) ?? 'UNKNOWN',
								response.error?.message ?? 'Unknown daemon error',
								{ context: response.error?.context as Record<string, unknown> | undefined },
							),
						),
					);
				}
			}
		});

		socket.on('error', (e) => {
			clearTimeout(timer);
			const isConnRefused = (e as NodeJS.ErrnoException).code === 'ECONNREFUSED';
			resolve(
				err(
					new IOError(
						isConnRefused ? 'IO_ERROR' : 'IO_ERROR',
						isConnRefused
							? `Daemon not running on ${host}:${port}. Start it with: pos dev`
							: `Connection error: ${e.message}`,
						{ cause: e },
					),
				),
			);
		});
	});
}
