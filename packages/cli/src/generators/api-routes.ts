import { entityName } from './names.js';
import type { FileWriter } from './files.js';

/**
 * Generate a Hono CRUD route file for a domain.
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
import { ${Name}, ${Name}Create, ${Name}Update } from '${scope}/sdk';

export const ${domain}Routes = new Hono();

const store = new Map<string, any>();

${domain}Routes.get('/', (c) => {
\treturn c.json({ ok: true, result: [...store.values()] });
});

${domain}Routes.get('/:id', (c) => {
\tconst item = store.get(c.req.param('id'));
\tif (!item) return c.json({ ok: false, error: { code: 'NOT_FOUND', message: '${Name} not found' } }, 404);
\treturn c.json({ ok: true, result: item });
});

${domain}Routes.post('/', async (c) => {
\tconst body = await c.req.json();
\tconst parsed = ${Name}Create.safeParse(body);
\tif (!parsed.success) {
\t\treturn c.json({ ok: false, error: { code: 'VALIDATION', message: 'Invalid input', context: parsed.error.issues } }, 400);
\t}
\tconst id = crypto.randomUUID();
\tconst now = new Date().toISOString();
\tconst item = { id, ...parsed.data, createdAt: now, updatedAt: now };
\tstore.set(id, item);
\treturn c.json({ ok: true, result: item }, 201);
});

${domain}Routes.patch('/:id', async (c) => {
\tconst existing = store.get(c.req.param('id'));
\tif (!existing) return c.json({ ok: false, error: { code: 'NOT_FOUND', message: '${Name} not found' } }, 404);
\tconst body = await c.req.json();
\tconst parsed = ${Name}Update.safeParse(body);
\tif (!parsed.success) {
\t\treturn c.json({ ok: false, error: { code: 'VALIDATION', message: 'Invalid input', context: parsed.error.issues } }, 400);
\t}
\tconst updated = { ...existing, ...parsed.data, updatedAt: new Date().toISOString() };
\tstore.set(c.req.param('id'), updated);
\treturn c.json({ ok: true, result: updated });
});

${domain}Routes.delete('/:id', (c) => {
\tif (!store.delete(c.req.param('id'))) {
\t\treturn c.json({ ok: false, error: { code: 'NOT_FOUND', message: '${Name} not found' } }, 404);
\t}
\treturn c.json({ ok: true, result: { deleted: true } });
});
`,
	);
}

/**
 * Generate the Hono API entry point that mounts all domain routes.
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
