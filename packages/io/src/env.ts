/**
 * The set of recognized runtime environments.
 *
 * @remarks
 * Used throughout the IO package to vary behavior (log levels,
 * pretty-printing, etc.) based on the deployment target.
 */
export type Environment = 'development' | 'staging' | 'production' | 'test';

/**
 * Detects the current runtime environment from `NODE_ENV`.
 *
 * @remarks
 * Reads `NODE_ENV` from the provided env map (or `process.env` by default)
 * and normalizes common aliases: `'prod'` maps to `'production'`,
 * `'stage'` to `'staging'`, and `'testing'` to `'test'`. Any unrecognized
 * or missing value defaults to `'development'`.
 *
 * @example
 * ```typescript
 * const env = detectEnv(process.env);
 * const env2 = detectEnv({ NODE_ENV: 'prod' }); // 'production'
 * ```
 *
 * @param envVars - Optional environment variable map to read from instead of `process.env`
 * @returns The detected Environment value
 */
export function detectEnv(envVars?: Record<string, string | undefined>): Environment {
	const source = envVars ?? process.env;
	const nodeEnv = source.NODE_ENV?.toLowerCase();

	switch (nodeEnv) {
		case 'production':
		case 'prod':
			return 'production';
		case 'staging':
		case 'stage':
			return 'staging';
		case 'test':
		case 'testing':
			return 'test';
		default:
			return 'development';
	}
}

/**
 * Checks whether the given (or detected) environment is `'development'`.
 *
 * @remarks
 * When called without arguments, detects the environment from `process.env`.
 * Pass an explicit Environment value to avoid repeated detection.
 *
 * @example
 * ```typescript
 * if (isDev('development')) {
 *   enableDevTools();
 * }
 * ```
 *
 * @param env - An explicit Environment to check, or `undefined` to auto-detect
 * @returns `true` if the environment is `'development'`
 */
export function isDev(env?: Environment): boolean {
	return (env ?? detectEnv()) === 'development';
}

/**
 * Checks whether the given (or detected) environment is `'production'`.
 *
 * @remarks
 * When called without arguments, detects the environment from `process.env`.
 * Pass an explicit Environment value to avoid repeated detection.
 *
 * @example
 * ```typescript
 * if (isProd('production')) {
 *   enableStrictSecurity();
 * }
 * ```
 *
 * @param env - An explicit Environment to check, or `undefined` to auto-detect
 * @returns `true` if the environment is `'production'`
 */
export function isProd(env?: Environment): boolean {
	return (env ?? detectEnv()) === 'production';
}

/**
 * Checks whether the given (or detected) environment is `'test'`.
 *
 * @remarks
 * When called without arguments, detects the environment from `process.env`.
 * Pass an explicit Environment value to avoid repeated detection.
 *
 * @example
 * ```typescript
 * if (isTest('test')) {
 *   useMockDatabase();
 * }
 * ```
 *
 * @param env - An explicit Environment to check, or `undefined` to auto-detect
 * @returns `true` if the environment is `'test'`
 */
export function isTest(env?: Environment): boolean {
	return (env ?? detectEnv()) === 'test';
}
