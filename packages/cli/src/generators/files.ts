import fs from 'node:fs';
import path from 'node:path';

/**
 * Tracked file writer that creates parent dirs and records all written paths.
 */
export interface FileWriter {
	write(relativePath: string, content: string): void;
	readonly files: string[];
}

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
