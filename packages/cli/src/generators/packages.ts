/**
 * @packageDocumentation
 *
 * Internal package.json/tsconfig.json scaffolding used by `pos init`.
 *
 * @internal
 */

import type { FileWriter } from './files.js';

interface PkgOptions {
	name: string;
	description: string;
	scripts?: Record<string, string>;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	main?: string;
	types?: string;
}

const BASE_DEV_DEPS = { typescript: '^5.7.0' };
const BASE_SCRIPTS = {
	build: 'tsc -b',
	typecheck: 'tsc --noEmit',
	clean: 'rm -rf dist *.tsbuildinfo',
};

/**
 * Generate a workspace package (package.json + tsconfig.json).
 * @internal
 */
export function generatePackage(
	w: FileWriter,
	pkgPath: string,
	opts: PkgOptions,
	tsRefs: string[] = [],
	tsOpts: Record<string, unknown> = {},
): void {
	const pkg = {
		name: opts.name,
		version: '0.1.0',
		type: 'module',
		description: opts.description,
		main: opts.main ?? './dist/index.js',
		types: opts.types ?? './dist/index.d.ts',
		exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' } },
		scripts: { ...BASE_SCRIPTS, ...opts.scripts },
		dependencies: opts.dependencies ?? {},
		devDependencies: { ...BASE_DEV_DEPS, ...opts.devDependencies },
	};

	const tsconfig: Record<string, unknown> = {
		extends: '../../tsconfig.json',
		compilerOptions: { outDir: './dist', rootDir: './src', ...tsOpts },
		include: ['src'],
		exclude: ['node_modules', 'dist'],
	};
	if (tsRefs.length > 0) {
		tsconfig.references = tsRefs.map((r: string) => ({ path: r }));
	}

	w.write(`${pkgPath}/package.json`, `${JSON.stringify(pkg, null, 2)}\n`);
	w.write(`${pkgPath}/tsconfig.json`, `${JSON.stringify(tsconfig, null, 2)}\n`);
}
