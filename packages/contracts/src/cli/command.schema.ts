import { z } from 'zod';

/**
 * IPC message type enum schema.
 *
 * @remarks
 * Zod enum of `request`, `response`, and `event` — the three IPC message categories.
 * Part of the cli domain (v1.0.0).
 */
export const MessageType = z.enum(['request', 'response', 'event']).describe('IPC message type');

/**
 * Inferred TypeScript type for the MessageType schema.
 *
 * @see {@link MessageType}
 */
export type MessageType = z.infer<typeof MessageType>;

/**
 * IPC request envelope sent from CLI to daemon.
 *
 * @remarks
 * Zod object schema containing a UUID `id`, dot-namespaced `command` path,
 * optional `params` record, and ISO 8601 `timestamp`.
 * Part of the cli domain (v1.0.0).
 */
export const IpcRequest = z
	.object({
		id: z.string().uuid().describe('Unique request identifier'),
		command: z.string().describe('Dot-namespaced command path (e.g., "service.list")'),
		params: z.record(z.string(), z.unknown()).default({}).describe('Command parameters'),
		timestamp: z.string().datetime().describe('ISO 8601 request timestamp'),
	})
	.describe('IPC request envelope sent from CLI to daemon');

/**
 * Inferred TypeScript type for the IpcRequest schema.
 *
 * @see {@link IpcRequest}
 */
export type IpcRequest = z.infer<typeof IpcRequest>;

/**
 * IPC response envelope sent from daemon to CLI.
 *
 * @remarks
 * Zod object schema containing a UUID `id` matching the request, boolean `ok` discriminator,
 * optional `result` payload, optional `error` details (code, message, suggestion, context),
 * and `duration` in milliseconds.
 * Part of the cli domain (v1.0.0).
 */
export const IpcResponse = z
	.object({
		id: z.string().uuid().describe('Matches the request ID'),
		ok: z.boolean().describe('Success discriminator'),
		result: z.unknown().optional().describe('Command result payload'),
		error: z
			.object({
				code: z.string().describe('Machine-readable error code'),
				message: z.string().describe('Human-readable description'),
				suggestion: z.string().optional().describe('How to fix the error'),
				context: z.record(z.string(), z.unknown()).optional().describe('Debugging context'),
			})
			.optional()
			.describe('Error details when ok=false'),
		duration: z.number().nonnegative().describe('Processing time in milliseconds'),
	})
	.describe('IPC response envelope sent from daemon to CLI');

/**
 * Inferred TypeScript type for the IpcResponse schema.
 *
 * @see {@link IpcResponse}
 */
export type IpcResponse = z.infer<typeof IpcResponse>;

/**
 * Push event from daemon to connected clients.
 *
 * @remarks
 * Zod object schema containing a `type` string (e.g., "task.progress"),
 * unknown `data` payload, and ISO 8601 `timestamp`.
 * Part of the cli domain (v1.0.0).
 */
export const IpcEvent = z
	.object({
		type: z.string().describe('Event type (e.g., "task.progress", "service.status")'),
		data: z.unknown().describe('Event payload'),
		timestamp: z.string().datetime().describe('ISO 8601 event timestamp'),
	})
	.describe('Push event from daemon to connected clients');

/**
 * Inferred TypeScript type for the IpcEvent schema.
 *
 * @see {@link IpcEvent}
 */
export type IpcEvent = z.infer<typeof IpcEvent>;

/**
 * Internal schema map for the command module.
 *
 * @remarks
 * Used by the schema registry to discover and register all command schemas.
 */
export const __schemas = { MessageType, IpcRequest, IpcResponse, IpcEvent } as const;
