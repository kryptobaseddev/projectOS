import path from 'node:path';
import type {
	DaemonConfig as DaemonConfigType,
	DaemonHealth as DaemonHealthType,
} from '@projectos/contracts';
import { type IOError, type Logger, type Result, createIO, err, ok } from '@projectos/io';
import { type AppPaths, resolveAppPaths } from '../platform/paths.js';
import { installSignalHandlers } from '../platform/signals.js';
import { type ServiceRegistry, createServiceRegistry } from '../service/registry.js';
import type { Service } from '../service/types.js';
import { type TcpServer, createTcpServer } from '../transport/server.js';
import { type PidManager, createPidManager } from './pid.js';
import { type ShutdownController, createShutdownController } from './shutdown.js';

/**
 * Union of lifecycle states a daemon can be in.
 *
 * @remarks
 * Transitions follow the sequence: stopped, starting, running, stopping, stopped.
 */
export type DaemonState = 'starting' | 'running' | 'stopping' | 'stopped';

/**
 * Public interface for controlling a background daemon process.
 *
 * @remarks
 * Provides start/stop lifecycle control, health reporting, and access to the
 * underlying service registry and filesystem paths.
 */
export interface Daemon {
	/** Current lifecycle state of the daemon. */
	readonly state: DaemonState;
	/** Resolved filesystem paths for daemon data, config, logs, etc. */
	readonly paths: AppPaths;
	/** Service registry managing all registered services. */
	readonly registry: ServiceRegistry;
	/** Start the daemon: acquire PID lock, start services, and begin listening. */
	start(): Promise<Result<void, IOError>>;
	/** Stop the daemon gracefully, executing all registered shutdown steps. */
	stop(): Promise<Result<void, IOError>>;
	/** Return a health snapshot of the daemon and all its services. */
	health(): DaemonHealthType;
}

/**
 * Configuration options for creating a daemon instance.
 *
 * @remarks
 * At minimum, a name, daemon config, and list of services are required. An
 * optional logger can be provided to override the default IO-created logger.
 */
export interface DaemonOptions {
	/** Unique name identifying this daemon, used for path resolution and logging. */
	name: string;
	/** Daemon configuration including host, port, log level, and grace period. */
	config: DaemonConfigType;
	/** Services to register and manage within the daemon lifecycle. */
	services: Service[];
	/**
	 * Optional logger override.
	 *
	 * @defaultValue Logger created internally via `createIO`
	 */
	logger?: Logger;
}

/**
 * Create a daemon instance with PID management, signal handling, and service orchestration.
 *
 * @remarks
 * Assembles a complete daemon by wiring together a PID manager, shutdown controller,
 * service registry, signal handlers, and a TCP server. Services are started in
 * dependency order and stopped in reverse order during shutdown.
 *
 * @example
 * ```typescript
 * const opts: DaemonOptions = {
 *   name: 'myapp',
 *   config: { host: '127.0.0.1', port: 9000, logLevel: 'info', gracePeriod: 5000 },
 *   services: [myService],
 * };
 * const daemon = createDaemon(opts);
 * await daemon.start();
 * ```
 *
 * @param options - Daemon configuration and services
 * @returns A fully wired Daemon instance ready to be started
 */
export function createDaemon(options: DaemonOptions): Daemon {
	const { name, config, services } = options;
	const paths = resolveAppPaths(name);
	const io = createIO({ name, logger: { level: config.logLevel } });
	const logger = options.logger ?? io.logger;

	const pidFile = path.join(paths.data, 'daemon.pid');
	const pid: PidManager = createPidManager(pidFile);
	const shutdown: ShutdownController = createShutdownController(config.gracePeriod);
	const registry: ServiceRegistry = createServiceRegistry(logger);
	let server: TcpServer | null = null;
	let state: DaemonState = 'stopped';
	let startedAt: number = Date.now();

	for (const svc of services) {
		registry.register(svc);
	}

	const daemon: Daemon = {
		get state() {
			return state;
		},
		paths,
		registry,

		async start(): Promise<Result<void, IOError>> {
			state = 'starting';

			// 1. Acquire PID lock
			const lockResult = pid.acquire();
			if (!lockResult.ok) {
				state = 'stopped';
				return lockResult;
			}
			shutdown.register({ name: 'release PID', fn: async () => pid.release() });

			// 2. Install signal handlers
			const removeSignals = installSignalHandlers(async (signal) => {
				logger.info(`Received ${signal}, shutting down...`);
				await daemon.stop();
				process.exit(0);
			});
			shutdown.register({ name: 'remove signal handlers', fn: async () => removeSignals() });

			// 3. Start services in dependency order
			logger.info('Starting services...');
			const startResult = await registry.startAll({ logger, config: {}, paths });
			if (!startResult.ok) {
				state = 'stopped';
				await shutdown.execute(logger);
				return startResult;
			}
			shutdown.register({
				name: 'stop services',
				fn: async () => {
					await registry.stopAll();
				},
			});

			// 4. Start TCP server with built-in daemon commands + service commands
			const handleCommand = async (
				command: string,
				params: Record<string, unknown>,
			): Promise<Result<unknown, IOError>> => {
				if (command === 'daemon.health') {
					return ok(daemon.health());
				}
				if (command === 'daemon.shutdown') {
					setTimeout(() => {
						daemon.stop().then(() => process.exit(0));
					}, 100);
					return ok({ shutting_down: true });
				}
				return registry.routeCommand(command, params);
			};
			server = createTcpServer({
				host: config.host,
				port: config.port,
				onCommand: handleCommand,
				logger,
			});
			const listenResult = await server.listen();
			if (!listenResult.ok) {
				state = 'stopped';
				await shutdown.execute(logger);
				return listenResult;
			}
			shutdown.register({ name: 'close TCP server', fn: async () => server?.close() });

			startedAt = Date.now();
			state = 'running';
			logger.info(`Daemon "${name}" running on ${config.host}:${config.port} (PID ${process.pid})`);
			return ok(undefined);
		},

		async stop(): Promise<Result<void, IOError>> {
			if (state === 'stopped' || state === 'stopping') return ok(undefined);
			state = 'stopping';
			logger.info('Shutting down...');
			await shutdown.execute(logger);
			state = 'stopped';
			logger.info('Daemon stopped.');
			return ok(undefined);
		},

		health(): DaemonHealthType {
			const mem = process.memoryUsage();
			const serviceHealths = registry.healthAll();
			const anyError = serviceHealths.some((s) => s.status === 'error');
			const anyStopped = serviceHealths.some((s) => s.status === 'stopped');

			return {
				status: anyError ? 'unhealthy' : anyStopped ? 'degraded' : 'healthy',
				pid: process.pid,
				uptime: (Date.now() - startedAt) / 1000,
				services: serviceHealths,
				memory: {
					heapUsed: mem.heapUsed,
					heapTotal: mem.heapTotal,
					rss: mem.rss,
				},
			};
		},
	};

	return daemon;
}
