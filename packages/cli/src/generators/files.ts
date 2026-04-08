/**
 * @packageDocumentation
 *
 * Internal file-writer helper used by scaffold generators.
 *
 * @internal
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * Tracked file writer that creates parent dirs and records all written paths.
 *
 * @internal
 */
export interface FileWriter {
	/** @internal */
	write(relativePath: string, content: string): void;
	/** @internal */
	readonly files: string[];
}

/**
 * Create a {@link FileWriter} rooted at `rootDir`.
 *
 * @param rootDir - Directory that all written paths are resolved against.
 * @returns A writer that records every path it writes.
 * @internal
 */
export function createFileWriter(rootDir: string): FileWriter {
	const files: string[] = [];
	return {
		write(relativePath: string, content: string): void {
			const fullPath = path.join(rootDir, relativePath);
			fs.mkdirSync(path.dirname(fullPath), { recursive: true });
			fs.writeFileSync(fullPath, content);
			files.push(relativePath);
		},
		get files() {
			return files;
		},
	};
}
