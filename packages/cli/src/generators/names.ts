/**
 * Naming utilities for schema and package generation.
 */

export function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Derive singular entity name from a domain name (e.g., "thoughts" -> "Thought"). */
export function entityName(domain: string): string {
	const singular = domain.endsWith('s') ? domain.slice(0, -1) : domain;
	return capitalize(singular);
}

/** Derive schema filename from domain (e.g., "thoughts" -> "thought"). */
export function schemaFileName(domain: string): string {
	return domain.endsWith('s') ? domain.slice(0, -1) : domain;
}
