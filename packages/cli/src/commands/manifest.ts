import fs from 'node:fs';
import path from 'node:path';
import { EXIT_CODES, createOutput } from '@projectos/cli-kernel';
import { defineCommand } from 'citty';

/**
 * CLI command that regenerates the `projectos.manifest.json` file from discovered packages.
 */
export const manifestCommand = defineCommand({
	meta: {
		name: 'manifest',
		description: 'Regenerate the projectos.manifest.json file',
	},
	args: {
		json: { type: 'boolean', description: 'JSON output', default: false },
	},
	run({ args }) {
		const output = createOutput(!!args.json);
		const rootDir = process.cwd();

		// Find existing manifest
		const manifestPath = path.join(rootDir, 'projectos.manifest.json');
		let existing: Record<string, any> = {};
		try {
			existing = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
		} catch {
			// No existing manifest
		}

		// Discover packages
		const packagesDir = path.join(rootDir, 'packages');
		const packages: any[] = [];
		if (fs.existsSync(packagesDir)) {
			for (const dir of fs.readdirSync(packagesDir)) {
				const pkgJsonPath = path.join(packagesDir, dir, 'package.json');
				if (fs.existsSync(pkgJsonPath)) {
					const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf-8'));
					packages.push({
						name: pkg.name,
						path: `packages/${dir}`,
						description: pkg.description ?? '',
					});
				}
			}
		}

		const manifest = {
			...existing,
			meta: {
				...(existing.meta ?? {}),
				generated: new Date().toISOString(),
			},
			packages,
		};

		fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
		output.success({ path: manifestPath, packages: packages.length });
	},
});
