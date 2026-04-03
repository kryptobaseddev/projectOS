import { randomUUID } from 'node:crypto';
import net from 'node:net';
import type {
	IpcRequest as IpcRequestType,
	IpcResponse as IpcResponseType,
} from '@projectos/contracts';
import { IOError, type Logger, type Result, err, ok } from '@projectos/io';
import { MSG_REQUEST, MSG_RESPONSE, createFrameReader, encodeMessage } from './framing.js';

/**
 * Handle for a running TCP server with listen and close controls.
 *
 * @remarks
 * Provides a minimal interface to start listening for framed IPC connections
 * and to shut the server down gracefully.
 */
export interface TcpServer {
	/** Begin listening for incoming connections. */
	listen(): Promise<Result<void, IOError>>;
	/** Close the server and stop accepting new connections. */
	close(): Promise<void>;
}

/**
 * Configuration for creating a TCP-based IPC server.
 *
 * @remarks
 * Specifies the network binding, a command handler for incoming requests,
 * and a logger for connection-level diagnostics.
 */
export interface TcpServerOptions {
	/** Hostname or IP address to bind the server to. */
	host: string;
	/** TCP port number to listen on. */
	port: number;
	/** Callback invoked for each incoming IPC request with command name and parameters. */
	onCommand: (
		command: string,
		params: Record<string, unknown>,
	) => Promise<Result<unknown, IOError>>;
	/** Logger instance for connection-level error and debug messages. */
	logger: Logger;
}

/**
 * Create a TCP server that handles length-prefixed JSON IPC requests.
 *
 * @remarks
 * Incoming connections are framed using the wire protocol from `framing.ts`.
 * Each request frame is decoded, dispatched to `onCommand`, and the result is
 * sent back as a response frame on the same socket.
 *
 * @example
 * ```typescript
 * const opts: TcpServerOptions = {
 *   host: '127.0.0.1',
 *   port: 9000,
 *   onCommand: async (cmd, params) => ok({ pong: true }),
 *   logger,
 * };
 * const server = createTcpServer(opts);
 * await server.listen();
 * ```
 *
 * @param options - Server configuration including host, port, command handler, and logger
 * @returns A TcpServer instance that can be started and stopped
 */
export function createTcpServer(options: TcpServerOptions): TcpServer {
	const { host, port, onCommand, logger } = options;
	let server: net.Server | null = null;

	return {
		listen(): Promise<Result<void, IOError>> {
			return new Promise((resolve) => {
				server = net.createServer((socket) => {
					const reader = createFrameReader();

					socket.on('data', (chunk) => {
						const frames = reader.push(chunk);
						for (const frame of frames) {
							if (frame.type !== MSG_REQUEST) continue;

							const req = frame.payload as IpcRequestType;
							const start = Date.now();

							onCommand(req.command, req.params ?? {}).then((result) => {
								const response: IpcResponseType = result.ok
									? {
											id: req.id ?? randomUUID(),
											ok: true,
											result: result.value,
											duration: Date.now() - start,
										}
									: {
											id: req.id ?? randomUUID(),
											ok: false,
											error: {
												code: result.error.code,
												message: result.error.message,
												context: result.error.context,
											},
											duration: Date.now() - start,
										};

								socket.write(encodeMessage(MSG_RESPONSE, response));
							});
						}
					});

					socket.on('error', (e) => {
						logger.error('Client connection error', { error: e.message });
					});
				});

				server.on('error', (e) => {
					resolve(
						err(
							new IOError('IO_ERROR', `TCP server failed to bind on ${host}:${port}`, {
								cause: e,
							}),
						),
					);
				});

				server.listen(port, host, () => {
					logger.debug(`TCP server listening on ${host}:${port}`);
					resolve(ok(undefined));
				});
			});
		},

		async close(): Promise<void> {
			return new Promise((resolve) => {
				if (!server) {
					resolve();
					return;
				}
				server.close(() => resolve());
			});
		},
	};
}
