/**
 * @packageDocumentation
 *
 * Shared Zod schema contracts for projectOS.
 *
 * @remarks
 * Re-exports all core domain schemas (result, error, metadata, pagination)
 * and cli domain schemas (command, config, health, service, transport),
 * plus the centralized {@link schemaRegistry}.
 */

export * from './core/index.js';
export * from './cli/index.js';
export { schemaRegistry } from './_registry.js';
