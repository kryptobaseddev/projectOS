/**
 * @packageDocumentation
 *
 * Internal Zod schema file generators used by `pos init`.
 *
 * @internal
 */

import { entityName, schemaFileName } from './names.js';
import type { FileWriter } from './files.js';

/**
 * Generate a Zod schema file + barrel for a domain.
 * Produces: {domain}/{entity}.schema.ts and {domain}/index.ts
 *
 * @internal
 */
export function generateDomainSchema(
	w: FileWriter,
	basePath: string,
	domain: string,
): void {
	const Name = entityName(domain);
	const file = schemaFileName(domain);

	const isTag = domain === 'tags';
	const fields = isTag
		? `\t\tname: z.string().min(1).max(100).describe('Tag name'),\n\t\tcolor: z.string().optional().describe('Hex color code'),`
		: `\t\ttitle: z.string().min(1).max(255).describe('${Name} title'),\n\t\tcontent: z.string().default('').describe('${Name} body content'),`;

	w.write(
		`${basePath}/${domain}/${file}.schema.ts`,
		`import { z } from 'zod';

/** @domain ${domain}  @version 1.0.0 */

export const ${Name} = z
\t.object({
\t\tid: z.string().uuid().describe('Unique identifier'),
${fields}
\t\tstatus: z.enum(['active', 'archived']).default('active').describe('Current status'),
\t\ttags: z.array(z.string()).default([]).describe('Associated tag IDs'),
\t\tcreatedAt: z.string().datetime().describe('Creation timestamp'),
\t\tupdatedAt: z.string().datetime().describe('Last update timestamp'),
\t})
\t.describe('${Name} entity');
export type ${Name} = z.infer<typeof ${Name}>;

export const ${Name}Create = ${Name}.omit({
\tid: true,
\tcreatedAt: true,
\tupdatedAt: true,
}).describe('Payload for creating a new ${Name.toLowerCase()}');
export type ${Name}Create = z.infer<typeof ${Name}Create>;

export const ${Name}Update = ${Name}Create.partial().describe('Payload for updating a ${Name.toLowerCase()}');
export type ${Name}Update = z.infer<typeof ${Name}Update>;

export const __schemas = { ${Name}, ${Name}Create, ${Name}Update } as const;
`,
	);

	w.write(
		`${basePath}/${domain}/index.ts`,
		`export {
\t${Name},
\t${Name}Create,
\t${Name}Update,
\ttype ${Name} as ${Name}Type,
\ttype ${Name}Create as ${Name}CreateType,
\ttype ${Name}Update as ${Name}UpdateType,
} from './${file}.schema.js';
`,
	);
}

/**
 * Generate the contracts barrel index that re-exports all domains.
 * @internal
 */
export function generateContractsIndex(
	w: FileWriter,
	basePath: string,
	domains: string[],
): void {
	const lines = domains.map((d: string) => `export * from './${d}/index.js';`);
	w.write(`${basePath}/index.ts`, `${lines.join('\n')}\n`);
}
