/**
 * @packageDocumentation
 *
 * The `@projectos/cli` package provides the `pos` command-line interface for
 * scaffolding, code generation, validation, and project management.
 *
 * @remarks
 * Entry point that registers all CLI subcommands (init, codegen, validate,
 * dev, manifest) and starts the application.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCliApp, runMain } from '@projectos/cli-kernel';
import { codegenCommand } from './commands/codegen.js';
import { devCommand } from './commands/dev.js';
import { initCommand } from './commands/init.js';
import { manifestCommand } from './commands/manifest.js';
import { validateCommand } from './commands/validate.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8')) as {
	version: string;
};

const app = createCliApp({
	name: 'pos',
	version: pkg.version,
	description: 'ProjectOS CLI — scaffold, codegen, validate, and manage type-safe projects',
	commands: {
		init: initCommand,
		codegen: codegenCommand,
		validate: validateCommand,
		dev: devCommand,
		manifest: manifestCommand,
	},
});

runMain(app);
