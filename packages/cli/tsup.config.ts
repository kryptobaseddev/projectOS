import { defineConfig } from 'tsup';

/**
 * Bundles the CLI into a single shippable package.
 *
 * All `@projectos/*` workspace deps are inlined via `noExternal` so that
 * `projectos` is the only package that needs to be published to npm.
 * Third-party deps remain external and are listed in package.json.
 */
export default defineConfig({
	entry: ['src/index.ts'],
	format: ['esm'],
	dts: true,
	clean: true,
	target: 'node22',
	splitting: false,
	sourcemap: true,
	minify: false,
	treeshake: true,
	noExternal: [/^@projectos\//],
	banner: { js: '#!/usr/bin/env node' },
});
