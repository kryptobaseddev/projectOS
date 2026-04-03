import fs from 'node:fs';
import path from 'node:path';
import { EXIT_CODES, createOutput } from '@projectos/cli-kernel';
import { ok, err, IOError } from '@projectos/io';
import { defineCommand } from 'citty';
import { z } from 'zod';
import {
	createFileWriter,
	generateRootConfigs,
	generatePackage,
	generateDomainSchema,
	generateContractsIndex,
	generateRouteFile,
	generateApiEntry,
	generateAgentsMd,
	generateManifest,
	generateDatabasePackage,
	generateFrontendPackage,
} from '../generators/index.js';

const InitInput = z.object({
	name: z.string().min(1).describe('Project name'),
	type: z.enum(['minimal', 'cli-app', 'api-server', 'full']).default('minimal'),
	description: z.string().default('A projectOS application'),
	domains: z.string().default(''),
	framework: z.enum(['sveltekit', 'next', 'hono', 'none']).default('none'),
	path: z.string().optional(),
});

/**
 * CLI command that scaffolds a new projectOS project.
 */
export const initCommand = defineCommand({
	meta: { name: 'init', description: 'Scaffold a new projectOS project' },
	args: {
		name: { type: 'positional', description: 'Project name', required: true },
		type: { type: 'string', description: 'Template (minimal | cli-app | api-server | full)', default: 'minimal' },
		description: { type: 'string', description: 'Project description', default: 'A projectOS application' },
		domains: { type: 'string', description: 'Comma-separated initial domains', default: '' },
		framework: { type: 'string', description: 'Framework (sveltekit | next | hono | none)', default: 'none' },
		path: { type: 'string', description: 'Target directory (defaults to cwd)' },
		json: { type: 'boolean', description: 'JSON output', default: false },
	},
	async run({ args }) {
		const output = createOutput(!!args.json);
		const parsed = InitInput.safeParse(args);
		if (!parsed.success) {
			output.error('VALIDATION', 'Invalid arguments', {
				issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
			});
			return output.exit(EXIT_CODES.VALIDATION);
		}

		const { name, type, description, domains, framework } = parsed.data;
		const targetDir = path.resolve(parsed.data.path ?? process.cwd(), name);
		const scope = `@${name}`;
		const isApiServer = type === 'api-server' || type === 'full';
		const domainList: string[] = domains
			? domains.split(',').map((d: string) => d.trim()).filter(Boolean)
			: [];

		if (fs.existsSync(targetDir)) {
			output.error('CONFLICT', `Directory already exists: ${targetDir}`, {
				suggestion: 'Choose a different name or remove the existing directory',
			});
			return output.exit(EXIT_CODES.ERROR);
		}

		output.info(`Creating projectOS project "${name}" (${type}) at ${targetDir}`);
		const w = createFileWriter(targetDir);

		// 1. Root configs
		generateRootConfigs(w, name, description, isApiServer);

		// 2. Contracts package + domain schemas
		generatePackage(w, 'packages/contracts', {
			name: `${scope}/contracts`,
			description: `Zod schemas — single source of truth for ${name}`,
			dependencies: { zod: '^3.24.0' },
		});
		for (const domain of domainList) {
			generateDomainSchema(w, 'packages/contracts/src', domain);
		}
		generateContractsIndex(w, 'packages/contracts/src', domainList);

		// 3. IO package
		generatePackage(w, 'packages/io', {
			name: `${scope}/io`,
			description: `Core IO utilities for ${name}`,
			dependencies: { [`${scope}/contracts`]: 'workspace:*', zod: '^3.24.0' },
		}, ['../contracts']);
		w.write('packages/io/src/result.ts', `export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };\n\nexport function ok<T>(value: T): Result<T, never> {\n\treturn { ok: true, value };\n}\n\nexport function err<E>(error: E): Result<never, E> {\n\treturn { ok: false, error };\n}\n`);
		w.write('packages/io/src/index.ts', "export { type Result, ok, err } from './result.js';\n");

		// 4. SDK package
		generatePackage(w, 'packages/sdk', {
			name: `${scope}/sdk`,
			description: `${name} SDK — re-exports contracts and IO`,
			dependencies: { [`${scope}/contracts`]: 'workspace:*', [`${scope}/io`]: 'workspace:*' },
		}, ['../contracts']);
		w.write('packages/sdk/src/index.ts', `export * from '${scope}/contracts';\nexport { type Result, ok, err } from '${scope}/io';\n`);

		// 5. Database package
		if (isApiServer) {
			generateDatabasePackage(w, scope, domainList);
		}

		// 6. API server (if applicable)
		if (isApiServer) {
			generatePackage(w, 'packages/api', {
				name: `${scope}/api`,
				description: `${name} API server`,
				scripts: { dev: 'node --watch --experimental-strip-types src/index.ts', start: 'node dist/index.js' },
				dependencies: {
					[`${scope}/sdk`]: 'workspace:*',
					[`${scope}/db`]: 'workspace:*',
					hono: '^4.6.0',
					'@hono/node-server': '^1.13.0',
					'drizzle-orm': '^0.44.0',
					zod: '^3.24.0',
				},
				devDependencies: { '@types/node': '^22.0.0' },
			}, ['../contracts'], { composite: false, incremental: false });
			for (const domain of domainList) {
				generateRouteFile(w, 'packages/api/src/routes', domain, scope);
			}
			generateApiEntry(w, 'packages/api/src', domainList, name);
		}

		// 7. Frontend package
		if (isApiServer) {
			generateFrontendPackage(w, name, scope, description, domainList);
		}

		// 8. Documentation
		generateAgentsMd(w, name, description, type, framework, domainList, isApiServer);
		generateManifest(w, name, description, type, framework, domainList, isApiServer);

		output.success({
			name,
			type,
			path: targetDir,
			framework,
			domains: domainList,
			packages: [`${scope}/contracts`, `${scope}/io`, `${scope}/sdk`, ...(isApiServer ? [`${scope}/api`] : [])],
			files: w.files.length,
			nextSteps: [`cd ${targetDir}`, 'pnpm install', 'pnpm build', ...(isApiServer ? ['pnpm dev'] : [])],
		});
	},
});
