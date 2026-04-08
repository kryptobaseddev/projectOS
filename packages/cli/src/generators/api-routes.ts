/**
 * @packageDocumentation
 *
 * Internal Hono + Drizzle route scaffold generator used by `pos init`.
 *
 * @internal
 */

import { entityName } from './names.js';
import type { FileWriter } from './files.js';

/**
 * Generate a Hono CRUD route file backed by Drizzle.
 * @internal
 */
export function generateRouteFile(
	w: FileWriter,
	routesPath: string,
	domain: string,
	scope: string,
): void {
	const Name = entityName(domain);

	w.write(
		`${routesPath}/${domain}.ts`,
		`import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { ${Name}Create, ${Name}Update } from '${scope}/sdk';
import { db, ${domain} } from '${scope}/db';

export const ${domain}Routes = new Hono();

${domain}Routes.get('/', (c) => {
\tconst items = db.select().from(${domain}).all();
\treturn c.json({ ok: true, result: items });
});

${domain}Routes.get('/:id', (c) => {
\tconst item = db.select().from(${domain}).where(eq(${domain}.id, c.req.param('id'))).get();
\tif (!item) return c.json({ ok: false, error: { code: 'NOT_FOUND', message: '${Name} not found' } }, 404);
\treturn c.json({ ok: true, result: item });
});

${domain}Routes.post('/', async (c) => {
\tconst body = await c.req.json();
\tconst parsed = ${Name}Create.safeParse(body);
\tif (!parsed.success) {
\t\treturn c.json({ ok: false, error: { code: 'VALIDATION', message: 'Invalid input', context: parsed.error.issues } }, 400);
\t}
\tconst item = db.insert(${domain}).values(parsed.data).returning().get();
\treturn c.json({ ok: true, result: item }, 201);
});

${domain}Routes.patch('/:id', async (c) => {
\tconst id = c.req.param('id');
\tconst existing = db.select().from(${domain}).where(eq(${domain}.id, id)).get();
\tif (!existing) return c.json({ ok: false, error: { code: 'NOT_FOUND', message: '${Name} not found' } }, 404);
\tconst body = await c.req.json();
\tconst parsed = ${Name}Update.safeParse(body);
\tif (!parsed.success) {
\t\treturn c.json({ ok: false, error: { code: 'VALIDATION', message: 'Invalid input', context: parsed.error.issues } }, 400);
\t}
\tconst updated = db.update(${domain})
\t\t.set({ ...parsed.data, updatedAt: new Date().toISOString() })
\t\t.where(eq(${domain}.id, id))
\t\t.returning()
\t\t.get();
\treturn c.json({ ok: true, result: updated });
});

${domain}Routes.delete('/:id', (c) => {
\tconst id = c.req.param('id');
\tconst deleted = db.delete(${domain}).where(eq(${domain}.id, id)).returning().get();
\tif (!deleted) return c.json({ ok: false, error: { code: 'NOT_FOUND', message: '${Name} not found' } }, 404);
\treturn c.json({ ok: true, result: { deleted: true } });
});
`,
	);
}

/**
 * Generate the Hono API entry point.
 * @internal
 */
export function generateApiEntry(
	w: FileWriter,
	apiSrcPath: string,
	domains: string[],
	name: string,
): void {
	const imports = domains
		.map((d: string) => `import { ${d}Routes } from './routes/${d}.js';`)
		.join('\n');
	const mounts = domains
		.map((d: string) => `app.route('/api/${d}', ${d}Routes);`)
		.join('\n');

	w.write(
		`${apiSrcPath}/index.ts`,
		`import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
${imports}

const app = new Hono();

app.use('*', cors());

app.get('/health', (c) => c.json({ status: 'ok', uptime: process.uptime() }));

${mounts}

app.notFound((c) => c.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404));

const port = parseInt(process.env.PORT ?? '3000', 10);
console.log(\`${name} API running on http://localhost:\${port}\`);
serve({ fetch: app.fetch, port });

export { app };
`,
	);
}
