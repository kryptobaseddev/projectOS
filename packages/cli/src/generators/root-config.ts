/**
 * @packageDocumentation
 *
 * Internal root config scaffold generator used by `pos init`.
 *
 * @internal
 */

import type { FileWriter } from './files.js';

/**
 * Generate all root config files (tsconfig, turbo, biome, gitignore, etc).
 * @internal
 */
export function generateRootConfigs(
	w: FileWriter,
	name: string,
	description: string,
	isApiServer: boolean,
): void {
	// package.json
	w.write(
		'package.json',
		`${JSON.stringify(
			{
				name,
				version: '0.1.0',
				private: true,
				type: 'module',
				description,
				scripts: {
					build: 'turbo run build',
					dev: isApiServer ? 'turbo run dev' : 'turbo run build --watch',
					typecheck: 'turbo run typecheck',
					test: 'vitest',
					lint: 'biome check .',
					'lint:fix': 'biome check --write .',
					...(isApiServer
						? {
								'db:push': 'cd packages/db && npx drizzle-kit push',
								'db:studio': 'cd packages/db && npx drizzle-kit studio',
							}
						: {}),
				},
				devDependencies: {
					'@biomejs/biome': '^1.9.0',
					turbo: '^2.3.0',
					typescript: '^5.7.0',
					vitest: '^3.0.0',
				},
				packageManager: 'pnpm@9.15.0',
				engines: { node: '>=20.0.0' },
			},
			null,
			2,
		)}\n`,
	);

	// pnpm-workspace.yaml
	w.write('pnpm-workspace.yaml', 'packages:\n  - "packages/*"\n');

	// tsconfig.json
	w.write(
		'tsconfig.json',
		`${JSON.stringify(
			{
				compilerOptions: {
					strict: true,
					target: 'ES2022',
					module: 'Node16',
					moduleResolution: 'Node16',
					esModuleInterop: true,
					skipLibCheck: true,
					forceConsistentCasingInFileNames: true,
					declaration: true,
					declarationMap: true,
					sourceMap: true,
					composite: true,
					incremental: true,
					isolatedModules: true,
					resolveJsonModule: true,
				},
				references: [{ path: 'packages/contracts' }, { path: 'packages/sdk' }],
				exclude: ['node_modules', 'dist'],
			},
			null,
			2,
		)}\n`,
	);

	// turbo.json
	w.write(
		'turbo.json',
		`${JSON.stringify(
			{
				$schema: 'https://turbo.build/schema.json',
				tasks: {
					build: { dependsOn: ['^build'], outputs: ['dist/**'] },
					typecheck: { dependsOn: ['^build'] },
					dev: { cache: false, persistent: true },
					lint: {},
					clean: { cache: false },
				},
			},
			null,
			2,
		)}\n`,
	);

	// biome.json
	w.write(
		'biome.json',
		`${JSON.stringify(
			{
				$schema: 'https://biomejs.dev/schemas/1.9.0/schema.json',
				organizeImports: { enabled: true },
				linter: { enabled: true, rules: { recommended: true } },
				formatter: { enabled: true, indentStyle: 'tab', lineWidth: 100 },
				javascript: { formatter: { quoteStyle: 'single', semicolons: 'always' } },
				files: { ignore: ['node_modules', 'dist', '*.json'] },
			},
			null,
			2,
		)}\n`,
	);

	// .gitignore
	w.write('.gitignore', 'node_modules/\ndist/\n.turbo/\n*.tsbuildinfo\n.DS_Store\n*.log\n');

	// CLAUDE.md
	w.write('CLAUDE.md', `@AGENTS.md\n@${name}.manifest.json\n`);
}
