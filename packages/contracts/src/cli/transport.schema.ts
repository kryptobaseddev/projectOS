import { z } from 'zod';

/**
 * IPC transport type enum schema.
 *
 * @remarks
 * Zod enum of `tcp`, `unix-socket`, and `named-pipe`.
 * Part of the cli domain (v1.0.0).
 */
export const TransportType = z
	.enum(['tcp', 'unix-socket', 'named-pipe'])
	.describe('IPC transport type');

/**
 * Inferred TypeScript type for the TransportType schema.
 *
 * @see {@link TransportType}
 */
export type TransportType = z.infer<typeof TransportType>;

/**
 * Daemon capability advertisement schema.
 *
 * @remarks
 * Zod object schema with daemon `version`, available `commands` paths,
 * registered `services` names, `transport` type, bound `host`, and `port`.
 * Part of the cli domain (v1.0.0).
 */
export const ServerCapabilities = z
	.object({
		version: z.string().describe('Daemon version'),
		commands: z.array(z.string()).describe('Available command paths'),
		services: z.array(z.string()).describe('Registered service names'),
		transport: TransportType,
		host: z.string().describe('Bound host address'),
		port: z.number().int().describe('Bound port'),
	})
	.describe('Daemon capability advertisement');

/**
 * Inferred TypeScript type for the ServerCapabilities schema.
 *
 * @see {@link ServerCapabilities}
 */
export type ServerCapabilities = z.infer<typeof ServerCapabilities>;

/**
 * Internal schema map for the transport module.
 *
 * @remarks
 * Used by the schema registry to discover and register all transport schemas.
 */
export const __schemas = { TransportType, ServerCapabilities } as const;
