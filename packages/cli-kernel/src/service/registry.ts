import type { ServiceHealth as ServiceHealthType } from '@projectos/contracts';
import { IOError, type Logger, type Result, err, ok } from '@projectos/io';
import { resolveDependencyOrder } from './dependencies.js';
import type { Service, ServiceCommand, ServiceContext } from './types.js';

/**
 * Central registry for managing service lifecycle, routing, and health reporting.
 *
 * @remarks
 * Holds all registered services, resolves their dependency order for startup,
 * and provides command routing to dispatch incoming requests to the correct
 * service handler.
 */
export interface ServiceRegistry {
	/** Register a service and index its commands for routing. */
	register(service: Service): void;
	/** Look up a service by name, returning `undefined` if not found. */
	get(name: string): Service | undefined;
	/** Return a summary list of all registered services with their dependencies. */
	list(): Array<{ name: string; description: string; dependencies: string[] }>;
	/** Initialize and start all services in topological dependency order. */
	startAll(context: ServiceContext): Promise<Result<void, IOError>>;
	/** Stop and destroy all services in reverse dependency order. */
	stopAll(): Promise<Result<void, IOError>>;
	/** Collect health status from every registered service. */
	healthAll(): ServiceHealthType[];
	/** Route a command path to its registered handler and return the result. */
	routeCommand(path: string, params: Record<string, unknown>): Promise<Result<unknown, IOError>>;
	/** Return every registered command across all services. */
	allCommands(): ServiceCommand[];
}

/**
 * Create a service registry that manages service lifecycle and command routing.
 *
 * @remarks
 * Services are started in topological dependency order (via Kahn's algorithm) and
 * stopped in reverse order. Commands from all services are indexed by path for
 * O(1) routing lookup.
 *
 * @example
 * ```typescript
 * const registry = createServiceRegistry(logger);
 * registry.register(myService);
 * await registry.startAll({ logger, config: {}, paths });
 * const result = await registry.routeCommand('myservice.status', {});
 * ```
 *
 * @param logger - Logger instance for service lifecycle messages
 * @returns A new ServiceRegistry instance
 */
export function createServiceRegistry(logger: Logger): ServiceRegistry {
	const services = new Map<string, Service>();
	const commands = new Map<string, ServiceCommand>();
	let startOrder: string[] = [];

	return {
		register(service: Service): void {
			services.set(service.name, service);
			for (const cmd of service.commands()) {
				commands.set(cmd.path, cmd);
			}
		},

		get(name: string): Service | undefined {
			return services.get(name);
		},

		list() {
			return [...services.values()].map((s) => ({
				name: s.name,
				description: s.description,
				dependencies: s.dependencies,
			}));
		},

		async startAll(context: ServiceContext): Promise<Result<void, IOError>> {
			const orderResult = resolveDependencyOrder([...services.values()]);
			if (!orderResult.ok) return orderResult;

			startOrder = orderResult.value;

			for (const name of startOrder) {
				const svc = services.get(name) as Service;
				try {
					logger.info(`Initializing service: ${name}`);
					await svc.init(context);
					logger.info(`Starting service: ${name}`);
					await svc.start();
				} catch (e) {
					return err(
						new IOError('IO_ERROR', `Service "${name}" failed to start`, {
							cause: e instanceof Error ? e : new Error(String(e)),
						}),
					);
				}
			}

			return ok(undefined);
		},

		async stopAll(): Promise<Result<void, IOError>> {
			// Stop in reverse dependency order
			for (let i = startOrder.length - 1; i >= 0; i--) {
				const name = startOrder[i];
				const svc = services.get(name);
				if (!svc) continue;
				try {
					logger.info(`Stopping service: ${name}`);
					await svc.stop();
					await svc.destroy();
				} catch (e) {
					logger.error(`Service "${name}" failed to stop cleanly`, {
						error: e instanceof Error ? e.message : String(e),
					});
				}
			}
			return ok(undefined);
		},

		healthAll(): ServiceHealthType[] {
			return [...services.values()].map((svc) => svc.health());
		},

		async routeCommand(
			cmdPath: string,
			params: Record<string, unknown>,
		): Promise<Result<unknown, IOError>> {
			const cmd = commands.get(cmdPath);
			if (!cmd) {
				return err(
					new IOError('NOT_FOUND', `Unknown command: ${cmdPath}`, {
						context: { command: cmdPath, available: [...commands.keys()] },
					}),
				);
			}

			try {
				const result = await cmd.handler(params);
				return ok(result);
			} catch (e) {
				return err(
					new IOError('IO_ERROR', `Command "${cmdPath}" failed`, {
						cause: e instanceof Error ? e : new Error(String(e)),
					}),
				);
			}
		},

		allCommands(): ServiceCommand[] {
			return [...commands.values()];
		},
	};
}
