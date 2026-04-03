import { IOError, type Result, err, ok } from '@projectos/io';
import type { Service } from './types.js';

/**
 * Resolve service start order using Kahn's algorithm (topological sort).
 *
 * @remarks
 * Builds a directed acyclic graph from service dependency declarations, then
 * performs a topological sort via Kahn's algorithm. Returns an error if any
 * service references an unknown dependency or if a circular dependency is detected.
 *
 * @example
 * ```typescript
 * const services = [dbService, apiService];
 * const order = resolveDependencyOrder(services);
 * if (order.ok) {
 *   console.log('Start order:', order.value);
 * }
 * ```
 *
 * @param services - Array of services whose dependency graph should be resolved
 * @returns Ordered service names on success, or an IOError describing the cycle or missing dependency
 */
export function resolveDependencyOrder(services: Service[]): Result<string[], IOError> {
	const names = new Set(services.map((s) => s.name));
	const inDegree = new Map<string, number>();
	const adjacency = new Map<string, string[]>();

	// Initialize
	for (const svc of services) {
		inDegree.set(svc.name, 0);
		adjacency.set(svc.name, []);
	}

	// Build graph
	for (const svc of services) {
		for (const dep of svc.dependencies) {
			if (!names.has(dep)) {
				return err(
					new IOError('CONFIG_ERROR', `Service "${svc.name}" depends on unknown service "${dep}"`, {
						context: { service: svc.name, missingDependency: dep },
					}),
				);
			}
			adjacency.get(dep)?.push(svc.name);
			inDegree.set(svc.name, (inDegree.get(svc.name) ?? 0) + 1);
		}
	}

	// Kahn's algorithm
	const queue: string[] = [];
	for (const [name, degree] of inDegree) {
		if (degree === 0) queue.push(name);
	}

	const order: string[] = [];
	while (queue.length > 0) {
		const current = queue.shift() as string;
		order.push(current);
		for (const neighbor of adjacency.get(current) ?? []) {
			const newDegree = (inDegree.get(neighbor) ?? 1) - 1;
			inDegree.set(neighbor, newDegree);
			if (newDegree === 0) queue.push(neighbor);
		}
	}

	if (order.length !== services.length) {
		const cycled = services.filter((s) => !order.includes(s.name)).map((s) => s.name);
		return err(
			new IOError(
				'CONFIG_ERROR',
				`Circular dependency detected among services: ${cycled.join(', ')}`,
				{
					context: { cyclicServices: cycled },
				},
			),
		);
	}

	return ok(order);
}
