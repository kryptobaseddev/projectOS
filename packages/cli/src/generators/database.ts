/**
 * @packageDocumentation
 *
 * Internal database-package scaffold generator used by `pos init`.
 *
 * @internal
 */

import { entityName } from './names.js';
import type { FileWriter } from './files.js';
import { generatePackage } from './packages.js';

/**
 * Generate the full database package with Drizzle ORM + SQLite.
 * @internal
 */
export function generateDatabasePackage(
	w: FileWriter,
	scope: string,
	domains: string[],
): void {
	generatePackage(w, 'packages/db', {
		name: `${scope}/db`,
		description: 'Database layer — Drizzle ORM + SQLite',
		scripts: {
			build: 'tsc -b',
			'db:push': 'drizzle-kit push',
			'db:generate': 'drizzle-kit generate',
			'db:studio': 'drizzle-kit studio',
		},
		dependencies: {
			[`${scope}/contracts`]: 'workspace:*',
			'drizzle-orm': '^0.44.0',
			'better-sqlite3': '^11.0.0',
		},
		devDependencies: {
			'drizzle-kit': '^0.31.0',
			'@types/better-sqlite3': '^7.6.0',
		},
	}, ['../contracts'], { composite: false, incremental: false });

	// drizzle.config.ts
	w.write(
		'packages/db/drizzle.config.ts',
		`import { defineConfig } from 'drizzle-kit';

export default defineConfig({
\tschema: './src/schema.ts',
\tout: './drizzle',
\tdialect: 'sqlite',
\tdbCredentials: {
\t\turl: process.env.DATABASE_URL ?? './data/local.db',
\t},
});
`,
	);

	// Drizzle schema — tables derived from domain names
	const imports: string[] = [];
	const tableExports: string[] = [];

	for (const domain of domains) {
		const Name = entityName(domain);
		const tableName = domain;
		const isTag = domain === 'tags';

		const fields = isTag
			? `\tname: text('name').notNull(),\n\tcolor: text('color'),`
			: `\ttitle: text('title').notNull(),\n\tcontent: text('content').default(''),`;

		tableExports.push(`export const ${tableName} = sqliteTable('${tableName}', {
\tid: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
${fields}
\tstatus: text('status', { enum: ['active', 'archived'] }).default('active').notNull(),
\ttags: text('tags', { mode: 'json' }).$type<string[]>().default([]),
\tcreatedAt: text('created_at').$defaultFn(() => new Date().toISOString()).notNull(),
\tupdatedAt: text('updated_at').$defaultFn(() => new Date().toISOString()).notNull(),
});
`);
	}

	w.write(
		'packages/db/src/schema.ts',
		`import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

${tableExports.join('\n')}`,
	);

	// Database client — auto-creates data dir AND tables on first import
	// Build CREATE TABLE SQL statements
	const createStatements: string[] = [];
	for (const domain of domains) {
		const isTag = domain === 'tags';
		const cols = isTag
			? 'name TEXT NOT NULL, color TEXT'
			: "title TEXT NOT NULL, content TEXT DEFAULT ''";
		createStatements.push(
			`sqlite.exec("CREATE TABLE IF NOT EXISTS ${domain} (id TEXT PRIMARY KEY, ${cols}, status TEXT NOT NULL DEFAULT 'active', tags TEXT DEFAULT '[]', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)");`,
		);
	}

	const clientLines = [
		"import Database from 'better-sqlite3';",
		"import { drizzle } from 'drizzle-orm/better-sqlite3';",
		"import * as schema from './schema.js';",
		"import fs from 'node:fs';",
		"import path from 'node:path';",
		"import { fileURLToPath } from 'node:url';",
		'',
		'const __dirname = path.dirname(fileURLToPath(import.meta.url));',
		"const defaultDbPath = path.resolve(__dirname, '..', 'data', 'local.db');",
		'const dbPath = process.env.DATABASE_URL ?? defaultDbPath;',
		'const dbDir = path.dirname(dbPath);',
		"if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });",
		'',
		'const sqlite = new Database(dbPath);',
		"sqlite.pragma('journal_mode = WAL');",
		'',
		'// Auto-create tables on first import',
		...createStatements,
		'',
		'export const db = drizzle(sqlite, { schema });',
		'export { schema };',
		'',
	];

	w.write('packages/db/src/client.ts', clientLines.join('\n'));

	// Barrel
	w.write(
		'packages/db/src/index.ts',
		`export { db, schema } from './client.js';\nexport * from './schema.js';\n`,
	);
}
