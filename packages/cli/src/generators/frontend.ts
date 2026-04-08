/**
 * @packageDocumentation
 *
 * Internal SvelteKit + DaisyUI frontend scaffold generator used by `pos init`.
 *
 * @internal
 */

import { entityName } from './names.js';
import type { FileWriter } from './files.js';

/**
 * Generate a full SvelteKit 5 + DaisyUI frontend package.
 * @internal
 */
export function generateFrontendPackage(
	w: FileWriter,
	name: string,
	scope: string,
	description: string,
	domains: string[],
): void {
	// package.json
	w.write(
		'packages/web/package.json',
		`${JSON.stringify(
			{
				name: `${scope}/web`,
				version: '0.1.0',
				type: 'module',
				description: `${name} web frontend — SvelteKit 5 + DaisyUI`,
				scripts: {
					dev: 'vite dev',
					build: 'vite build',
					preview: 'vite preview',
					typecheck: 'svelte-kit sync && svelte-check --tsconfig ./tsconfig.json',
				},
				dependencies: {
					[`${scope}/sdk`]: 'workspace:*',
				},
				devDependencies: {
					'@sveltejs/adapter-node': '^5.0.0',
					'@sveltejs/kit': '^2.0.0',
					'@sveltejs/vite-plugin-svelte': '^5.0.0',
					svelte: '^5.0.0',
					'svelte-check': '^4.0.0',
					vite: '^6.0.0',
					typescript: '^5.7.0',
					tailwindcss: '^4.0.0',
					'@tailwindcss/vite': '^4.0.0',
					daisyui: '^5.0.0',
				},
			},
			null,
			2,
		)}\n`,
	);

	// svelte.config.js
	w.write(
		'packages/web/svelte.config.js',
		`import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
\tpreprocess: vitePreprocess(),
\tkit: {
\t\tadapter: adapter(),
\t},
};
`,
	);

	// vite.config.ts
	w.write(
		'packages/web/vite.config.ts',
		`import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
\tplugins: [tailwindcss(), sveltekit()],
\tserver: {
\t\tproxy: {
\t\t\t'/api': 'http://localhost:3000',
\t\t\t'/health': 'http://localhost:3000',
\t\t},
\t},
});
`,
	);

	// tsconfig.json
	w.write(
		'packages/web/tsconfig.json',
		`{
\t"extends": "./.svelte-kit/tsconfig.json",
\t"compilerOptions": {
\t\t"strict": true,
\t\t"moduleResolution": "bundler"
\t}
}
`,
	);

	// app.html
	w.write(
		'packages/web/src/app.html',
		`<!doctype html>
<html lang="en" data-theme="dark">
\t<head>
\t\t<meta charset="utf-8" />
\t\t<meta name="viewport" content="width=device-width, initial-scale=1" />
\t\t<title>${name}</title>
\t\t%sveltekit.head%
\t</head>
\t<body>
\t\t%sveltekit.body%
\t</body>
</html>
`,
	);

	// app.css — Tailwind v4 + DaisyUI
	w.write(
		'packages/web/src/app.css',
		`@import 'tailwindcss';
@plugin 'daisyui';
`,
	);

	// Typed API client
	w.write(
		'packages/web/src/lib/api.ts',
		`const API_BASE = '/api';

interface ApiResult<T> {
\tok: boolean;
\tresult?: T;
\terror?: { code: string; message: string; context?: unknown };
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
\tconst res = await fetch(\`\${API_BASE}\${path}\`, {
\t\theaders: { 'Content-Type': 'application/json', ...init?.headers },
\t\t...init,
\t});
\treturn res.json();
}

export const api = {
\tlist: <T>(resource: string) => request<T[]>(\`/\${resource}\`),
\tget: <T>(resource: string, id: string) => request<T>(\`/\${resource}/\${id}\`),
\tcreate: <T>(resource: string, data: unknown) =>
\t\trequest<T>(\`/\${resource}\`, { method: 'POST', body: JSON.stringify(data) }),
\tupdate: <T>(resource: string, id: string, data: unknown) =>
\t\trequest<T>(\`/\${resource}/\${id}\`, { method: 'PATCH', body: JSON.stringify(data) }),
\tremove: (resource: string, id: string) =>
\t\trequest<{ deleted: boolean }>(\`/\${resource}/\${id}\`, { method: 'DELETE' }),
};
`,
	);

	// Root layout (Svelte 5 — $props() for children)
	w.write(
		'packages/web/src/routes/+layout.svelte',
		`<script>
\timport '../app.css';
\tlet { children } = $props();
</script>

<div class="min-h-screen bg-base-200">
\t<div class="navbar bg-base-100 shadow-lg">
\t\t<div class="flex-1">
\t\t\t<a href="/" class="btn btn-ghost text-xl">${name}</a>
\t\t</div>
\t\t<div class="flex-none">
\t\t\t<ul class="menu menu-horizontal px-1">
${domains.map((d: string) => `\t\t\t\t<li><a href="/${d}">${entityName(d)}s</a></li>`).join('\n')}
\t\t\t</ul>
\t\t</div>
\t</div>
\t<main class="container mx-auto p-6">
\t\t{@render children()}
\t</main>
</div>
`,
	);

	// Home page
	w.write(
		'packages/web/src/routes/+page.svelte',
		`<script lang="ts">
\timport { api } from '$lib/api';
\timport { onMount } from 'svelte';

\tlet stats = $state<Record<string, number>>({});

\tonMount(async () => {
${domains.map((d: string) => `\t\tconst ${d} = await api.list('${d}');\n\t\tstats['${d}'] = ${d}.result?.length ?? 0;`).join('\n')}
\t});
</script>

<div class="hero min-h-[50vh]">
\t<div class="hero-content text-center">
\t\t<div>
\t\t\t<h1 class="text-5xl font-bold">${name}</h1>
\t\t\t<p class="py-6">${description}</p>
\t\t\t<div class="stats shadow">
${domains.map((d: string) => `\t\t\t\t<div class="stat">
\t\t\t\t\t<div class="stat-title">${entityName(d)}s</div>
\t\t\t\t\t<div class="stat-value">{stats['${d}'] ?? '—'}</div>
\t\t\t\t</div>`).join('\n')}
\t\t\t</div>
\t\t</div>
\t</div>
</div>
`,
	);

	// Domain pages
	for (const domain of domains) {
		const Name = entityName(domain);
		const isTag = domain === 'tags';
		const titleField = isTag ? 'name' : 'title';
		const contentField = isTag ? 'color' : 'content';

		// List page
		w.write(
			`packages/web/src/routes/${domain}/+page.svelte`,
			`<script lang="ts">
\timport { api } from '$lib/api';
\timport { onMount } from 'svelte';

\tlet items = $state<any[]>([]);
\tlet ${titleField} = $state('');
\tlet ${contentField} = $state('');
\tlet loading = $state(false);

\tasync function load() {
\t\tconst res = await api.list('${domain}');
\t\tif (res.ok) items = res.result ?? [];
\t}

\tasync function create() {
\t\tif (!${titleField}.trim()) return;
\t\tloading = true;
\t\tawait api.create('${domain}', { ${titleField}, ${contentField} });
\t\t${titleField} = '';
\t\t${contentField} = '';
\t\tawait load();
\t\tloading = false;
\t}

\tasync function remove(id: string) {
\t\tawait api.remove('${domain}', id);
\t\tawait load();
\t}

\tasync function toggleArchive(item: any) {
\t\tawait api.update('${domain}', item.id, {
\t\t\tstatus: item.status === 'active' ? 'archived' : 'active',
\t\t});
\t\tawait load();
\t}

\tonMount(load);
</script>

<div class="flex justify-between items-center mb-6">
\t<h1 class="text-3xl font-bold">${Name}s</h1>
\t<div class="badge badge-lg">{items.length} total</div>
</div>

<div class="card bg-base-100 shadow-xl mb-6">
\t<div class="card-body">
\t\t<h2 class="card-title">New ${Name}</h2>
\t\t<div class="form-control gap-3">
\t\t\t<input
\t\t\t\ttype="text"
\t\t\t\tplaceholder="${isTag ? 'Tag name' : `${Name} title`}"
\t\t\t\tclass="input input-bordered w-full"
\t\t\t\tbind:value={${titleField}}
\t\t\t\tonkeydown={(e) => e.key === 'Enter' && create()}
\t\t\t/>
${isTag
	? `\t\t\t<input type="color" class="input input-bordered w-20 h-10" bind:value={${contentField}} />`
	: `\t\t\t<textarea class="textarea textarea-bordered" placeholder="Details..." bind:value={${contentField}}></textarea>`}
\t\t\t<button class="btn btn-primary" onclick={create} disabled={loading}>
\t\t\t\t{loading ? 'Creating...' : 'Create ${Name}'}
\t\t\t</button>
\t\t</div>
\t</div>
</div>

<div class="space-y-3">
\t{#each items as item (item.id)}
\t\t<div class="card bg-base-100 shadow" class:opacity-50={item.status === 'archived'}>
\t\t\t<div class="card-body flex-row items-center justify-between py-4">
\t\t\t\t<div>
\t\t\t\t\t<h3 class="font-semibold" class:line-through={item.status === 'archived'}>
${isTag ? `\t\t\t\t\t\t<span class="badge" style="background-color: {item.color}">&nbsp;</span> {item.name}` : `\t\t\t\t\t\t{item.title}`}
\t\t\t\t\t</h3>
${!isTag ? `\t\t\t\t\t{#if item.content}<p class="text-sm opacity-70">{item.content}</p>{/if}` : ''}
\t\t\t\t\t<div class="flex gap-1 mt-1">
\t\t\t\t\t\t{#each item.tags as tag}
\t\t\t\t\t\t\t<span class="badge badge-sm badge-outline">{tag}</span>
\t\t\t\t\t\t{/each}
\t\t\t\t\t</div>
\t\t\t\t</div>
\t\t\t\t<div class="flex gap-2">
\t\t\t\t\t<button class="btn btn-sm btn-ghost" onclick={() => toggleArchive(item)}>
\t\t\t\t\t\t{item.status === 'active' ? '✓' : '↩'}
\t\t\t\t\t</button>
\t\t\t\t\t<button class="btn btn-sm btn-ghost btn-error" onclick={() => remove(item.id)}>✕</button>
\t\t\t\t</div>
\t\t\t</div>
\t\t</div>
\t{:else}
\t\t<div class="text-center py-12 opacity-50">No ${domain} yet. Create one above.</div>
\t{/each}
</div>
`,
		);
	}
}
