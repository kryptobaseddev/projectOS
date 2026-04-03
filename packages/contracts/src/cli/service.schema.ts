import { z } from 'zod';

/**
 * Metadata about a registered service.
 *
 * @remarks
 * Zod object schema with `name`, `description`, optional `dependencies` array
 * (default empty), and `enabled` flag (default true).
 * Part of the cli domain (v1.0.0).
 */
export const ServiceInfo = z
	.object({
		name: z.string().describe('Unique service name'),
		description: z.string().describe('Human-readable service description'),
		dependencies: z.array(z.string()).default([]).describe('Names of services this depends on'),
		enabled: z.boolean().default(true).describe('Whether the service is enabled'),
	})
	.describe('Metadata about a registered service');

/**
 * Inferred TypeScript type for the ServiceInfo schema.
 *
 * @see {@link ServiceInfo}
 */
export type ServiceInfo = z.infer<typeof ServiceInfo>;

/**
 * A command registered by a service.
 *
 * @remarks
 * Zod object schema with dot-namespaced `path`, `description`, owning `service` name,
 * and `requiresDaemon` flag (default true).
 * Part of the cli domain (v1.0.0).
 */
export const ServiceCommand = z
	.object({
		path: z.string().describe('Dot-namespaced command path (e.g., "codegen.run")'),
		description: z.string().describe('What this command does'),
		service: z.string().describe('Name of the service that handles this command'),
		requiresDaemon: z
			.boolean()
			.default(true)
			.describe('Whether this command requires a running daemon'),
	})
	.describe('A command registered by a service');

/**
 * Inferred TypeScript type for the ServiceCommand schema.
 *
 * @see {@link ServiceCommand}
 */
export type ServiceCommand = z.infer<typeof ServiceCommand>;

/**
 * Internal schema map for the service module.
 *
 * @remarks
 * Used by the schema registry to discover and register all service schemas.
 */
export const __schemas = { ServiceInfo, ServiceCommand } as const;
