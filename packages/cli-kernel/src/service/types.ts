import type { ServiceHealth as ServiceHealthType } from '@projectos/contracts';
import type { Logger } from '@projectos/io';
import type { AppPaths } from '../platform/paths.js';

/**
 * Runtime context provided to each service during initialization.
 *
 * @remarks
 * Contains the logger, configuration map, and resolved application paths that
 * services need to set up their internal state.
 */
export interface ServiceContext {
	/** Logger instance scoped to the daemon for structured log output. */
	logger: Logger;
	/** Key-value configuration map passed through from the daemon. */
	config: Record<string, unknown>;
	/** Resolved application filesystem paths (data, config, cache, log, temp). */
	paths: AppPaths;
}

/**
 * A command exposed by a service for remote invocation via the transport layer.
 *
 * @remarks
 * Commands are registered in the service registry and can be routed to by their
 * dot-delimited path (e.g. `"myservice.status"`).
 */
export interface ServiceCommand {
	/** Dot-delimited command path used for routing (e.g. `"myservice.status"`). */
	path: string;
	/** Human-readable description of what this command does. */
	description: string;
	/** Async handler invoked when the command is routed to. */
	handler: (params: Record<string, unknown>) => Promise<unknown>;
}

/**
 * Lifecycle interface for a managed daemon service.
 *
 * @remarks
 * Services follow a four-phase lifecycle: init, start, stop, destroy. They
 * declare dependencies on other services by name, which determines start/stop
 * ordering. Each service also exposes health status and a set of remotely
 * invocable commands.
 */
export interface Service {
	/** Unique name identifying this service within the registry. */
	name: string;
	/** Human-readable description of the service's purpose. */
	description: string;
	/** Names of other services this service depends on (started first). */
	dependencies: string[];
	/** Initialize the service with the daemon-provided context. */
	init(context: ServiceContext): Promise<void>;
	/** Start the service after initialization is complete. */
	start(): Promise<void>;
	/** Stop the service, releasing runtime resources. */
	stop(): Promise<void>;
	/** Destroy the service, performing final cleanup after stop. */
	destroy(): Promise<void>;
	/** Return the current health status of this service. */
	health(): ServiceHealthType;
	/** Return the list of commands this service exposes for remote invocation. */
	commands(): ServiceCommand[];
}
