/**
 * @packageDocumentation
 *
 * CLI kernel package providing daemon lifecycle, service management, transport,
 * and CLI scaffolding primitives for building background-daemon-based CLI tools.
 *
 * @remarks
 * Re-exports platform utilities (paths, process, signals), daemon management
 * (PID, shutdown, daemon lifecycle), service orchestration (registry, dependency
 * resolution), transport layer (framing, TCP server, client), and CLI scaffolding
 * (Zod-to-Citty integration, output handling, exit codes, app builder).
 */
export { type AppPaths, resolveAppPaths } from './platform/paths.js';
export { daemonize, isProcessRunning, killProcess } from './platform/process.js';
export { installSignalHandlers, type ShutdownHandler } from './platform/signals.js';

// Daemon
export { type PidManager, createPidManager } from './daemon/pid.js';
export {
	type ShutdownController,
	type ShutdownStep,
	createShutdownController,
} from './daemon/shutdown.js';
export {
	type Daemon,
	type DaemonOptions,
	type DaemonState,
	createDaemon,
} from './daemon/daemon.js';

// Service
export type { Service, ServiceContext, ServiceCommand } from './service/types.js';
export { type ServiceRegistry, createServiceRegistry } from './service/registry.js';
export { resolveDependencyOrder } from './service/dependencies.js';

// Transport
export {
	encodeMessage,
	decodeMessage,
	createFrameReader,
	MSG_REQUEST,
	MSG_RESPONSE,
	MSG_EVENT,
	type FrameType,
} from './transport/framing.js';
export { type TcpServer, type TcpServerOptions, createTcpServer } from './transport/server.js';
export { sendCommand } from './transport/client.js';

// CLI
export { zodToCittyArgs, zodToCommand, type ZodCommandOptions } from './cli/citty.js';
export { defineCommand, runMain } from 'citty';
export { type OutputHandler, createOutput } from './cli/output.js';
export { EXIT_CODES, type ExitCode } from './cli/exit-codes.js';
export { type CliAppOptions, createCliApp } from './cli/app.js';
