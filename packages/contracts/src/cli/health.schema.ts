import { z } from 'zod';

/**
 * Current state of a service enum schema.
 *
 * @remarks
 * Zod enum of `initializing`, `running`, `stopped`, and `error`.
 * Part of the cli domain (v1.0.0).
 */
export const ServiceStatus = z
	.enum(['initializing', 'running', 'stopped', 'error'])
	.describe('Current state of a service');

/**
 * Inferred TypeScript type for the ServiceStatus schema.
 *
 * @see {@link ServiceStatus}
 */
export type ServiceStatus = z.infer<typeof ServiceStatus>;

/**
 * Health report for a single service.
 *
 * @remarks
 * Zod object schema with `name`, `status` (ServiceStatus), optional `lastCheck`
 * datetime, optional `message`, and optional `metadata` record.
 *
 * @see {@link ServiceStatus}
 * Part of the cli domain (v1.0.0).
 */
export const ServiceHealth = z
	.object({
		name: z.string().describe('Service name'),
		status: ServiceStatus,
		lastCheck: z.string().datetime().optional().describe('Timestamp of last health check'),
		message: z.string().optional().describe('Status message or error detail'),
		metadata: z.record(z.string(), z.unknown()).optional().describe('Service-specific health data'),
	})
	.describe('Health report for a single service');

/**
 * Inferred TypeScript type for the ServiceHealth schema.
 *
 * @see {@link ServiceHealth}
 */
export type ServiceHealth = z.infer<typeof ServiceHealth>;

/**
 * Full daemon health report schema.
 *
 * @remarks
 * Zod object schema with overall `status` (healthy/degraded/unhealthy), `pid`,
 * `uptime` in seconds, per-service `services` array (ServiceHealth),
 * and `memory` usage (heapUsed, heapTotal, rss in bytes).
 *
 * @see {@link ServiceHealth}
 * Part of the cli domain (v1.0.0).
 */
export const DaemonHealth = z
	.object({
		status: z.enum(['healthy', 'degraded', 'unhealthy']).describe('Overall daemon health'),
		pid: z.number().int().describe('Daemon process ID'),
		uptime: z.number().nonnegative().describe('Seconds since daemon start'),
		services: z.array(ServiceHealth).describe('Per-service health reports'),
		memory: z
			.object({
				heapUsed: z.number().nonnegative().describe('Heap used in bytes'),
				heapTotal: z.number().nonnegative().describe('Total heap in bytes'),
				rss: z.number().nonnegative().describe('Resident set size in bytes'),
			})
			.describe('Memory usage'),
	})
	.describe('Full daemon health report');

/**
 * Inferred TypeScript type for the DaemonHealth schema.
 *
 * @see {@link DaemonHealth}
 */
export type DaemonHealth = z.infer<typeof DaemonHealth>;

/**
 * Internal schema map for the health module.
 *
 * @remarks
 * Used by the schema registry to discover and register all health schemas.
 */
export const __schemas = { ServiceStatus, ServiceHealth, DaemonHealth } as const;
