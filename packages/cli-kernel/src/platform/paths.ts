import envPaths from 'env-paths';

/**
 * XDG-compliant application filesystem paths.
 *
 * @remarks
 * Provides platform-specific directory paths following the XDG Base Directory
 * Specification on Linux and equivalent conventions on macOS/Windows.
 */
export interface AppPaths {
	/** PID file, daemon state, socket info */
	data: string;
	/** Config files */
	config: string;
	/** Cached codegen output */
	cache: string;
	/** Daemon logs */
	log: string;
	/** Temporary files during codegen */
	temp: string;
}

/**
 * Resolve platform-specific application paths for the given app name.
 *
 * @remarks
 * Delegates to the `env-paths` package to produce XDG-compliant directories
 * without a suffix (e.g. `~/.local/share/myapp` instead of `~/.local/share/myapp-nodejs`).
 *
 * @example
 * ```typescript
 * const paths = resolveAppPaths('myapp');
 * console.log(paths.data); // ~/.local/share/myapp
 * ```
 *
 * @param appName - Application name used to derive directory paths
 * @returns Resolved filesystem paths for data, config, cache, log, and temp directories
 */
export function resolveAppPaths(appName: string): AppPaths {
	return envPaths(appName, { suffix: '' });
}
