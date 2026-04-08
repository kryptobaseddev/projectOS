/**
 * @packageDocumentation
 *
 * Internal documentation scaffold generators used by `pos init`.
 *
 * @internal
 */

import { capitalize, entityName } from './names.js';
import type { FileWriter } from './files.js';

/**
 * Generate AGENTS.md with full project documentation.
 * @internal
 */
export function generateAgentsMd(
	w: FileWriter,
	name: string,
	description: string,
	type: string,
	framework: string,
	domains: string[],
	isApiServer: boolean,
): void {
	const scope = `@${name}`;

	const endpointDocs = domains
		.map(
			(d: string) =>
				`- \`GET /api/${d}\` — List all\n- \`POST /api/${d}\` — Create\n- \`GET /api/${d}/:id\` — Get by ID\n- \`PATCH /api/${d}/:id\` — Update\n- \`DELETE /api/${d}/:id\` — Delete`,
		)
		.join('\n');

	const apiSection = isApiServer
		? `\n## API Server\n\n\`\`\`bash\npnpm dev           # Start API server with hot reload\n\`\`\`\n\nAPI runs on \`http://localhost:3000\`. All responses: \`{ ok: true/false, result/error }\`.\n\n### Endpoints\n${endpointDocs}\n- \`GET /health\` — Health check\n`
		: '';

	const domainDocs = domains
		.map((d: string) => {
			const Name = entityName(d);
			return `- **${d}** — ${Name}, ${Name}Create, ${Name}Update schemas`;
		})
		.join('\n');

	const arch = `${scope}/contracts  (Zod schemas — single source of truth)
       |
       +---> ${scope}/io   (Result type, utilities)
       |         |
       +---------+---> ${scope}/sdk  (re-exports for consumers)${isApiServer ? `\n                          |\n                          +---> ${scope}/api  (Hono API server)` : ''}`;

	w.write(
		'AGENTS.md',
		`# ${name}\n\n${description}\n\n## Build and Run\n\n\`\`\`bash\npnpm install       # Install dependencies\npnpm build         # Build all packages\npnpm typecheck     # Type-check all packages\npnpm lint          # Lint + format check\n\`\`\`\n${apiSection}\n## Architecture\n\nContract-first monorepo. All types defined as Zod schemas in \`packages/contracts/\`.\n\n\`\`\`\n${arch}\n\`\`\`\n\n## Domains\n${domainDocs}\n\n## Adding Types\n\n1. Create \`packages/contracts/src/{domain}/{name}.schema.ts\`\n2. Export \`__schemas\` record\n3. Add barrel export in \`packages/contracts/src/{domain}/index.ts\`\n4. Re-export in \`packages/contracts/src/index.ts\`\n`,
	);
}

/**
 * Generate the LLM-readable project manifest.
 * @internal
 */
export function generateManifest(
	w: FileWriter,
	name: string,
	description: string,
	type: string,
	framework: string,
	domains: string[],
	isApiServer: boolean,
): void {
	const scope = `@${name}`;
	const packages = [
		{ name: `${scope}/contracts`, path: 'packages/contracts', role: 'contracts' },
		{ name: `${scope}/io`, path: 'packages/io', role: 'core' },
		{ name: `${scope}/sdk`, path: 'packages/sdk', role: 'sdk' },
	];
	if (isApiServer) {
		packages.push({ name: `${scope}/api`, path: 'packages/api', role: 'api' });
	}

	const manifest = {
		$schema: 'https://projectos.dev/schemas/manifest.json',
		version: '0.1.0',
		meta: { name, description, generated: new Date().toISOString(), template: type, framework },
		packages,
		contracts: {
			domains: domains.map((d: string) => {
				const Name = entityName(d);
				return { name: d, path: `packages/contracts/src/${d}`, schemas: [Name, `${Name}Create`, `${Name}Update`] };
			}),
		},
		conventions: {
			schemaFiles: '*.schema.ts in packages/contracts/src/{domain}/',
			packageNaming: `${scope}/{name}`,
			buildOrder: `contracts -> io -> sdk${isApiServer ? ' -> api' : ''}`,
			errorHandling: 'Use Result<T, E>, not thrown exceptions',
			apiEnvelope: '{ ok: true/false, result/error }',
		},
	};

	w.write(`${name}.manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
}
