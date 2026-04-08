# projectos-monorepo — API Reference

## Table of Contents

- [Functions](#functions)
- [Types](#types)
- [Classes](#classes)
- [Constants](#constants)

## Functions

### `createFileWriter`

Create a `FileWriter` rooted at `rootDir`.

```typescript
(rootDir: string) => FileWriter
```

**Parameters:**

- `rootDir` — Directory that all written paths are resolved against.

**Returns:** A writer that records every path it writes.

### `capitalize`

```typescript
(s: string) => string
```

### `entityName`

Derive singular entity name from a domain name (e.g., "thoughts" - "Thought").

```typescript
(domain: string) => string
```

### `schemaFileName`

Derive schema filename from domain (e.g., "thoughts" - "thought").

```typescript
(domain: string) => string
```

### `generateDomainSchema`

Generate a Zod schema file + barrel for a domain. Produces: domain/entity.schema.ts and domain/index.ts

```typescript
(w: FileWriter, basePath: string, domain: string) => void
```

### `generateContractsIndex`

Generate the contracts barrel index that re-exports all domains.

```typescript
(w: FileWriter, basePath: string, domains: string[]) => void
```

### `generatePackage`

Generate a workspace package (package.json + tsconfig.json).

```typescript
(w: FileWriter, pkgPath: string, opts: PkgOptions, tsRefs?: string[], tsOpts?: Record<string, unknown>) => void
```

### `generateRouteFile`

Generate a Hono CRUD route file backed by Drizzle.

```typescript
(w: FileWriter, routesPath: string, domain: string, scope: string) => void
```

### `generateApiEntry`

Generate the Hono API entry point.

```typescript
(w: FileWriter, apiSrcPath: string, domains: string[], name: string) => void
```

### `generateRootConfigs`

Generate all root config files (tsconfig, turbo, biome, gitignore, etc).

```typescript
(w: FileWriter, name: string, description: string, isApiServer: boolean) => void
```

### `generateAgentsMd`

Generate AGENTS.md with full project documentation.

```typescript
(w: FileWriter, name: string, description: string, type: string, framework: string, domains: string[], isApiServer: boolean) => void
```

### `generateManifest`

Generate the LLM-readable project manifest.

```typescript
(w: FileWriter, name: string, description: string, type: string, framework: string, domains: string[], isApiServer: boolean) => void
```

### `generateDatabasePackage`

Generate the full database package with Drizzle ORM + SQLite.

```typescript
(w: FileWriter, scope: string, domains: string[]) => void
```

### `generateFrontendPackage`

Generate a full SvelteKit 5 + DaisyUI frontend package.

```typescript
(w: FileWriter, name: string, scope: string, description: string, domains: string[]) => void
```

### `resolveAppPaths`

Resolve platform-specific application paths for the given app name.

```typescript
(appName: string) => AppPaths
```

**Parameters:**

- `appName` — Application name used to derive directory paths

**Returns:** Resolved filesystem paths for data, config, cache, log, and temp directories

```typescript
const paths = resolveAppPaths('myapp');
console.log(paths.data); // ~/.local/share/myapp
```

### `daemonize`

Fork the current script as a detached background daemon.

```typescript
(scriptPath: string, args: string[], logPath?: string) => Result<number, IOError>
```

**Parameters:**

- `scriptPath` — Absolute path to the Node.js script to fork
- `args` — CLI arguments forwarded to the child process
- `logPath` — Optional file path for stdout/stderr redirection

**Returns:** The child process PID on success, or an IOError on failure

```typescript
const result = daemonize('./server.js', ['--port', '3000']);
if (result.ok) {
  console.log(`Daemon started with PID ${result.value}`);
}
```

### `isProcessRunning`

Check if a process is running via signal-0.

```typescript
(pid: number) => boolean
```

**Parameters:**

- `pid` — Process ID to check

**Returns:** `true` if the process exists and is reachable, `false` otherwise

```typescript
if (isProcessRunning(1234)) {
  console.log('Process is alive');
}
```

### `killProcess`

Send a signal to a process.

```typescript
(pid: number, signal?: NodeJS.Signals) => Result<void, IOError>
```

**Parameters:**

- `pid` — Process ID to signal
- `signal` — POSIX signal name to send

**Returns:** Void on success, or an IOError if the signal could not be delivered

```typescript
const result = killProcess(1234, 'SIGINT');
if (!result.ok) {
  console.error(result.error.message);
}
```

### `installSignalHandlers`

Install signal handlers for graceful shutdown.

```typescript
(handler: ShutdownHandler) => () => void
```

**Parameters:**

- `handler` — Async function called once when SIGTERM or SIGINT is received

```typescript
const remove = installSignalHandlers(async (signal) => {
  console.log(`Received ${signal}, cleaning up...`);
  await cleanup();
  process.exit(0);
});
// Later, to remove the handlers:
remove();
```

### `createPidManager`

Create a PID manager backed by the given file path.

```typescript
(pidFilePath: string) => PidManager
```

**Parameters:**

- `pidFilePath` — Absolute path to the PID lock file

**Returns:** A new PidManager instance

```typescript
const pid = createPidManager('/tmp/myapp/daemon.pid');
const result = pid.acquire();
if (result.ok) {
  // PID lock held
  pid.release();
}
```

### `createShutdownController`

Create a LIFO shutdown controller with a forced-exit timeout.

```typescript
(forceTimeoutMs: number) => ShutdownController
```

**Parameters:**

- `forceTimeoutMs` — Maximum milliseconds allowed for the entire shutdown sequence

**Returns:** A new ShutdownController instance

```typescript
const shutdown = createShutdownController(5000);
shutdown.register({ name: 'close DB', fn: async () => db.close() });
shutdown.register({ name: 'flush logs', fn: async () => logger.flush() });
await shutdown.execute(logger); // flush logs runs first, then close DB
```

### `resolveDependencyOrder`

Resolve service start order using Kahn's algorithm (topological sort).

```typescript
(services: Service[]) => Result<string[], IOError>
```

**Parameters:**

- `services` — Array of services whose dependency graph should be resolved

**Returns:** Ordered service names on success, or an IOError describing the cycle or missing dependency

```typescript
const services = [dbService, apiService];
const order = resolveDependencyOrder(services);
if (order.ok) {
  console.log('Start order:', order.value);
}
```

### `createServiceRegistry`

Create a service registry that manages service lifecycle and command routing.

```typescript
(logger: Logger) => ServiceRegistry
```

**Parameters:**

- `logger` — Logger instance for service lifecycle messages

**Returns:** A new ServiceRegistry instance

```typescript
const registry = createServiceRegistry(logger);
registry.register(myService);
await registry.startAll({ logger, config: {}, paths });
const result = await registry.routeCommand('myservice.status', {});
```

### `encodeMessage`

Encode a typed payload into a length-prefixed binary frame.

```typescript
(type: FrameType, payload: unknown) => Buffer
```

**Parameters:**

- `type` — Frame type byte (request, response, or event)
- `payload` — Arbitrary data to serialize as JSON

**Returns:** A Buffer containing the complete wire-format frame

```typescript
const frame = encodeMessage(MSG_REQUEST, { command: 'ping' });
socket.write(frame);
```

### `decodeMessage`

Decode a single frame from a buffer into its type and payload.

```typescript
(buffer: Buffer) => { type: FrameType; payload: unknown; } | null
```

**Parameters:**

- `buffer` — Buffer containing a potential wire-format frame

**Returns:** The decoded frame type and payload, or `null` if the buffer is incomplete

```typescript
const result = decodeMessage(buffer);
if (result) {
  console.log(result.type, result.payload);
}
```

### `createFrameReader`

Create a stateful frame reader that accumulates TCP chunks and yields complete frames.

```typescript
() => { push(chunk: Buffer): Array<{ type: FrameType; payload: unknown; }>; }
```

**Returns:** An object with a `push` method that accepts chunks and returns decoded frames

```typescript
const reader = createFrameReader();
socket.on('data', (chunk) => {
  const frames = reader.push(chunk);
  for (const frame of frames) {
    console.log(frame.type, frame.payload);
  }
});
```

### `createTcpServer`

Create a TCP server that handles length-prefixed JSON IPC requests.

```typescript
(options: TcpServerOptions) => TcpServer
```

**Parameters:**

- `options` — Server configuration including host, port, command handler, and logger

**Returns:** A TcpServer instance that can be started and stopped

```typescript
const opts: TcpServerOptions = {
  host: '127.0.0.1',
  port: 9000,
  onCommand: async (cmd, params) => ok({ pong: true }),
  logger,
};
const server = createTcpServer(opts);
await server.listen();
```

### `createDaemon`

Create a daemon instance with PID management, signal handling, and service orchestration.

```typescript
(options: DaemonOptions) => Daemon
```

**Parameters:**

- `options` — Daemon configuration and services

**Returns:** A fully wired Daemon instance ready to be started

```typescript
const opts: DaemonOptions = {
  name: 'myapp',
  config: { host: '127.0.0.1', port: 9000, logLevel: 'info', gracePeriod: 5000 },
  services: [myService],
};
const daemon = createDaemon(opts);
await daemon.start();
```

### `sendCommand`

Send a command to the daemon via TCP and wait for the response.

```typescript
(host: string, port: number, command: string, params?: Record<string, unknown>, timeout?: number) => Promise<Result<unknown, IOError>>
```

**Parameters:**

- `host` — Hostname or IP address of the daemon
- `port` — TCP port the daemon is listening on
- `command` — Dot-delimited command path to invoke
- `params` — Key-value parameters to pass with the command
- `timeout` — Maximum milliseconds to wait for a response

**Returns:** The command result on success, or an IOError on failure or timeout

```typescript
const result = await sendCommand('127.0.0.1', 9000, 'daemon.health', {}, 5000);
if (result.ok) {
  console.log(result.value);
}
```

### `createOutput`

Create a dual-mode output handler.

```typescript
(jsonMode: boolean) => OutputHandler
```

**Parameters:**

- `jsonMode` — When `true`, emit structured JSON; when `false`, emit human-readable text

**Returns:** An OutputHandler configured for the specified mode

```typescript
const output = createOutput(false);
output.success({ status: 'ok' });
output.info('Operation complete');
```

### `zodToCittyArgs`

Convert a Zod object schema into Citty argument definitions.

```typescript
(schema: ZodObject) => ArgsDef
```

**Parameters:**

- `schema` — Zod object schema to convert

**Returns:** Citty argument definitions derived from the schema

```typescript
import { z } from 'zod';
const schema = z.object({ port: z.number().default(3000).describe('Server port') });
const args = zodToCittyArgs(schema);
```

### `zodToCommand`

Build a complete Citty command from a Zod schema.

```typescript
(options: ZodCommandOptions) => CommandDef<{ json: { type: "boolean"; description: string; default: false; }; quiet: { type: "boolean"; description: string; default: false; }; verbose: { type: "boolean"; description: string; default: false; }; }>
```

**Parameters:**

- `options` — Command name, description, Zod schema, and handler

**Returns:** A Citty CommandDef ready to be registered with a CLI application

```typescript
const opts: ZodCommandOptions = {
  name: 'greet',
  description: 'Say hello',
  inputSchema: z.object({ name: z.string() }),
  handler: async (input) => ok(`Hello, ${input.name}!`),
};
const cmd = zodToCommand(opts);
```

### `createCliApp`

Assemble a full CLI application with built-in daemon/service subcommands plus user-provided domain commands.

```typescript
(options: CliAppOptions) => import("citty").CommandDef<import("citty").ArgsDef>
```

**Parameters:**

- `options` — Application identity, commands, services, and config

**Returns:** A Citty root CommandDef ready for `runMain`

```typescript
const opts: CliAppOptions = { name: 'myapp', version: pkg.version, description: 'My CLI tool' };
const app = createCliApp(opts);
runMain(app);
```

### `discover`

Discover all schema files in the contracts package.

```typescript
(contractsDir: string) => Promise<DiscoveredSchema[]>
```

**Parameters:**

- `contractsDir` — The path to the compiled contracts directory

**Returns:** An array of discovered schemas with domain qualification

```typescript
const schemas = await discover('packages/contracts/dist');
console.log(schemas.map(s => s.qualifiedName));
```

### `generateJsonSchemas`

Convert each discovered Zod schema to JSON Schema and write output files.

```typescript
(schemas: DiscoveredSchema[], outputDir: string) => Promise<GeneratedJsonSchema[]>
```

**Parameters:**

- `schemas` — The discovered Zod schemas to convert
- `outputDir` — The directory to write JSON Schema files to

**Returns:** An array of generated JSON Schema descriptors

```typescript
const jsonSchemas = await generateJsonSchemas(schemas, 'generated/json-schema');
console.log(jsonSchemas.length);
```

### `generateSdkBarrel`

Generate SDK barrel exports with validator functions.

```typescript
(schemas: DiscoveredSchema[], outputDir: string) => Promise<string>
```

**Parameters:**

- `schemas` — The discovered schemas to generate barrel exports for
- `outputDir` — The directory where the generated barrel file will be written

**Returns:** The absolute file path of the generated barrel module

```typescript
const barrelPath = await generateSdkBarrel(schemas, 'packages/sdk/src/generated');
console.log(`Generated barrel at ${barrelPath}`);
```

### `runPipeline`

Run the codegen pipeline.

```typescript
(options: PipelineOptions) => Promise<PipelineResult>
```

**Parameters:**

- `options` — Configuration for the pipeline run including root directory and stage

**Returns:** The pipeline result containing discovered schemas, JSON schemas, and barrel path

```typescript
const result = await runPipeline({ rootDir: '/path/to/repo' });
console.log(result.schemas.length);
```

### `normalizeError`

Normalizes any thrown value into an IOError.

```typescript
(err: unknown) => IOError
```

**Parameters:**

- `err` — The unknown value to normalize

**Returns:** An IOError instance representing the original error

```typescript
try {
  throw 'something went wrong';
} catch (e) {
  const ioErr = normalizeError(e);
  console.log(ioErr.code); // 'UNKNOWN'
}
```

### `isErrorCode`

Checks whether an unknown value is an IOError with a specific code.

```typescript
(err: unknown, code: ErrorCodeValue) => boolean
```

**Parameters:**

- `err` — The value to check
- `code` — The error code to compare against

**Returns:** `true` if `err` is an IOError whose code matches

```typescript
try {
  await loadUser(id);
} catch (e) {
  if (isErrorCode(e, 'NOT_FOUND')) {
    return null;
  }
  throw e;
}
```

### `notFound`

Creates an IOError with code `'NOT_FOUND'`.

```typescript
(message: string, context?: Record<string, unknown>) => IOError
```

**Parameters:**

- `message` — A human-readable description of what was not found
- `context` — Optional diagnostic metadata

**Returns:** An IOError with code `'NOT_FOUND'`

```typescript
throw notFound('User not found', { userId: '123' });
```

### `validation`

Creates an IOError with code `'VALIDATION'`.

```typescript
(message: string, context?: Record<string, unknown>) => IOError
```

**Parameters:**

- `message` — A human-readable description of the validation failure
- `context` — Optional diagnostic metadata

**Returns:** An IOError with code `'VALIDATION'`

```typescript
throw validation('Email is required', { field: 'email' });
```

### `unauthorized`

Creates an IOError with code `'UNAUTHORIZED'`.

```typescript
(message: string, context?: Record<string, unknown>) => IOError
```

**Parameters:**

- `message` — A human-readable description of the authorization failure
- `context` — Optional diagnostic metadata

**Returns:** An IOError with code `'UNAUTHORIZED'`

```typescript
throw unauthorized('Invalid token', { endpoint: '/api/admin' });
```

### `conflict`

Creates an IOError with code `'CONFLICT'`.

```typescript
(message: string, context?: Record<string, unknown>) => IOError
```

**Parameters:**

- `message` — A human-readable description of the conflict
- `context` — Optional diagnostic metadata

**Returns:** An IOError with code `'CONFLICT'`

```typescript
throw conflict('Username already taken', { username: 'alice' });
```

### `ok`

Creates a successful Result containing the given value.

```typescript
<T>(value: T) => Result<T, never>
```

**Parameters:**

- `value` — The success value to wrap

**Returns:** A Result in the success state containing the value

```typescript
const result = ok(42);
// => { ok: true, value: 42 }
```

### `err`

Creates a failed Result containing the given error.

```typescript
<E>(error: E) => Result<never, E>
```

**Parameters:**

- `error` — The error value to wrap

**Returns:** A Result in the error state containing the error

```typescript
const result = err(new Error('not found'));
// => { ok: false, error: Error('not found') }
```

### `isOk`

Type guard that checks whether a Result is in the success state.

```typescript
<T, E>(result: Result<T, E>) => result is { ok: true; value: T; }
```

**Parameters:**

- `result` — The Result to check

**Returns:** `true` if the Result is a success, narrowing the type accordingly

```typescript
const result = ok(42);
if (isOk(result)) {
  console.log(result.value); // 42
}
```

### `isErr`

Type guard that checks whether a Result is in the error state.

```typescript
<T, E>(result: Result<T, E>) => result is { ok: false; error: E; }
```

**Parameters:**

- `result` — The Result to check

**Returns:** `true` if the Result is an error, narrowing the type accordingly

```typescript
const result = err(new Error('fail'));
if (isErr(result)) {
  console.log(result.error.message); // 'fail'
}
```

### `unwrap`

Extracts the success value from a Result, throwing if it is an error.

```typescript
<T, E>(result: Result<T, E>) => T
```

**Parameters:**

- `result` — The Result to unwrap

**Returns:** The success value

```typescript
const value = unwrap(ok(42)); // 42
unwrap(err(new Error('boom'))); // throws Error('boom')
```

### `unwrapOr`

Extracts the success value from a Result, returning a fallback if it is an error.

```typescript
<T, E>(result: Result<T, E>, fallback: T) => T
```

**Parameters:**

- `result` — The Result to unwrap
- `fallback` — The value to return if the Result is an error

**Returns:** The success value or the fallback

```typescript
unwrapOr(ok(42), 0);  // 42
unwrapOr(err(new Error('fail')), 0);  // 0
```

### `mapResult`

Transforms the success value of a Result using the provided function.

```typescript
<T, U, E>(result: Result<T, E>, fn: (value: T) => U) => Result<U, E>
```

**Parameters:**

- `result` — The Result to transform
- `fn` — The function to apply to the success value

**Returns:** A new Result with the transformed value, or the original error

```typescript
const doubled = mapResult(ok(21), (v) => v * 2);
// => { ok: true, value: 42 }
```

### `mapErr`

Transforms the error value of a Result using the provided function.

```typescript
<T, E, F>(result: Result<T, E>, fn: (error: E) => F) => Result<T, F>
```

**Parameters:**

- `result` — The Result to transform
- `fn` — The function to apply to the error value

**Returns:** A new Result with the transformed error, or the original success

```typescript
const mapped = mapErr(err('not found'), (msg) => new Error(msg));
// => { ok: false, error: Error('not found') }
```

### `flatMap`

Chains a Result-producing function onto a successful Result.

```typescript
<T, U, E>(result: Result<T, E>, fn: (value: T) => Result<U, E>) => Result<U, E>
```

**Parameters:**

- `result` — The Result to chain from
- `fn` — The function that produces the next Result

**Returns:** The Result produced by `fn`, or the original error

```typescript
const parsed = flatMap(ok('42'), (s) => {
  const n = Number(s);
  return isNaN(n) ? err(new Error('NaN')) : ok(n);
});
// => { ok: true, value: 42 }
```

### `fromPromise`

Converts a Promise into a Result, catching any rejection as an error.

```typescript
<T>(promise: Promise<T>) => Promise<Result<T, Error>>
```

**Parameters:**

- `promise` — The promise to convert

**Returns:** A promise that resolves to a Result wrapping the outcome

```typescript
const result = await fromPromise(fetch('/api/data'));
if (isOk(result)) {
  console.log(result.value);
}
```

### `loadConfig`

Loads and validates configuration from environment variables against a Zod schema.

```typescript
<T extends ZodType>(options: ConfigOptions<T>) => Result<z.infer<T>, IOError>
```

**Parameters:**

- `options` — Configuration loading options including schema and defaults

**Returns:** A Result containing the validated config or a validation IOError

```typescript
import { z } from 'zod';
import { loadConfig, isOk } from '@projectos/io';

const schema = z.object({ port: z.coerce.number(), host: z.string() });
const result = loadConfig({ name: 'server', schema, defaults: { port: 3000 } });
if (isOk(result)) {
  console.log(result.value.port);
}
```

### `createContext`

Creates a new Context with a unique ID, timestamp, and empty metadata map.

```typescript
(name: string, id?: string) => Context
```

**Parameters:**

- `name` — A human-readable name for the context
- `id` — An optional explicit ID; defaults to a random UUID

**Returns:** A new Context instance

```typescript
const ctx = createContext('user-request', 'req-001');
ctx.set('userId', '123');
console.log(ctx.elapsed()); // ms since creation
```

### `detectEnv`

Detects the current runtime environment from `NODE_ENV`.

```typescript
(envVars?: Record<string, string | undefined>) => Environment
```

**Parameters:**

- `envVars` — Optional environment variable map to read from instead of `process.env`

**Returns:** The detected Environment value

```typescript
const env = detectEnv(process.env);
const env2 = detectEnv({ NODE_ENV: 'prod' }); // 'production'
```

### `isDev`

Checks whether the given (or detected) environment is `'development'`.

```typescript
(env?: Environment) => boolean
```

**Parameters:**

- `env` — An explicit Environment to check, or `undefined` to auto-detect

**Returns:** `true` if the environment is `'development'`

```typescript
if (isDev('development')) {
  enableDevTools();
}
```

### `isProd`

Checks whether the given (or detected) environment is `'production'`.

```typescript
(env?: Environment) => boolean
```

**Parameters:**

- `env` — An explicit Environment to check, or `undefined` to auto-detect

**Returns:** `true` if the environment is `'production'`

```typescript
if (isProd('production')) {
  enableStrictSecurity();
}
```

### `isTest`

Checks whether the given (or detected) environment is `'test'`.

```typescript
(env?: Environment) => boolean
```

**Parameters:**

- `env` — An explicit Environment to check, or `undefined` to auto-detect

**Returns:** `true` if the environment is `'test'`

```typescript
if (isTest('test')) {
  useMockDatabase();
}
```

### `createLogger`

Creates a structured Logger backed by pino.

```typescript
(options?: LoggerOptions) => Logger
```

**Parameters:**

- `options` — Configuration options for the logger

**Returns:** A Logger instance ready for use

```typescript
const opts: LoggerOptions = { name: 'app', level: 'debug', pretty: true };
const logger = createLogger(opts);
logger.info('Server started', { port: 3000 });
```

### `createIO`

Creates a fully configured IO instance with logging, environment, and context support.

```typescript
(options?: IOOptions) => IO
```

**Parameters:**

- `options` — Configuration options for the IO instance

**Returns:** A fully configured IO instance

```typescript
const io = createIO({ name: 'my-service' });
io.logger.info('Started', { env: io.env });
const ctx = io.createContext('request');
```

### `getSchema`

Look up a Zod schema by its domain-qualified name.

```typescript
(qualifiedName: string) => ZodType | undefined
```

**Parameters:**

- `qualifiedName` — Fully qualified name in `domain.Name` form.

**Returns:** The registered Zod schema, or `undefined` if unknown.

### `listSchemas`

List every domain-qualified schema name in the registry.

```typescript
() => string[]
```

**Returns:** Array of `domain.Name` keys registered at codegen time.

### `validate`

Validate arbitrary data against a registered schema.

```typescript
<T>(qualifiedName: string, data: unknown) => { ok: true; value: T; } | { ok: false; errors: Array<{ path: string; message: string; }>; }
```

**Parameters:**

- `qualifiedName` — Fully qualified schema name in `domain.Name` form.
- `data` — Arbitrary input to validate.

**Returns:** Success Result with `value`, or error Result with parsed issues.

## Types

### `FileWriter`

Tracked file writer that creates parent dirs and records all written paths.

```typescript
FileWriter
```

**Members:**

- `write`
- `files`

### `AppPaths`

XDG-compliant application filesystem paths.

```typescript
AppPaths
```

**Members:**

- `data` — PID file, daemon state, socket info
- `config` — Config files
- `cache` — Cached codegen output
- `log` — Daemon logs
- `temp` — Temporary files during codegen

### `ShutdownHandler`

Async callback invoked when a termination signal is received.

```typescript
ShutdownHandler
```

### `PidManager`

Manages a PID file to ensure single-instance daemon execution.

```typescript
PidManager
```

**Members:**

- `acquire` — Acquire the PID lock, writing the current process ID to the PID file.
- `release` — Release the PID lock by deleting the PID file.
- `read` — Read the PID from the PID file, or return `null` if absent or unparseable.
- `isLocked` — Check whether the PID file exists and the recorded process is still running.

### `ShutdownStep`

A named cleanup step executed during graceful shutdown.

```typescript
ShutdownStep
```

### `ShutdownController`

Orchestrates an ordered sequence of shutdown steps.

```typescript
ShutdownController
```

**Members:**

- `register` — Register a shutdown step to be executed during graceful shutdown.
- `execute` — Execute all registered steps in reverse order with a forced-exit timeout.

### `ServiceContext`

Runtime context provided to each service during initialization.

```typescript
ServiceContext
```

**Members:**

- `logger` — Logger instance scoped to the daemon for structured log output.
- `config` — Key-value configuration map passed through from the daemon.
- `paths` — Resolved application filesystem paths (data, config, cache, log, temp).

### `ServiceCommand`

A command exposed by a service for remote invocation via the transport layer.

```typescript
ServiceCommand
```

**Members:**

- `path` — Dot-delimited command path used for routing (e.g. `"myservice.status"`).
- `description` — Human-readable description of what this command does.
- `handler` — Async handler invoked when the command is routed to.

### `Service`

Lifecycle interface for a managed daemon service.

```typescript
Service
```

**Members:**

- `name` — Unique name identifying this service within the registry.
- `description` — Human-readable description of the service's purpose.
- `dependencies` — Names of other services this service depends on (started first).
- `init` — Initialize the service with the daemon-provided context.
- `start` — Start the service after initialization is complete.
- `stop` — Stop the service, releasing runtime resources.
- `destroy` — Destroy the service, performing final cleanup after stop.
- `health` — Return the current health status of this service.
- `commands` — Return the list of commands this service exposes for remote invocation.

### `ServiceRegistry`

Central registry for managing service lifecycle, routing, and health reporting.

```typescript
ServiceRegistry
```

**Members:**

- `register` — Register a service and index its commands for routing.
- `get` — Look up a service by name, returning `undefined` if not found.
- `list` — Return a summary list of all registered services with their dependencies.
- `startAll` — Initialize and start all services in topological dependency order.
- `stopAll` — Stop and destroy all services in reverse dependency order.
- `healthAll` — Collect health status from every registered service.
- `routeCommand` — Route a command path to its registered handler and return the result.
- `allCommands` — Return every registered command across all services.

### `FrameType`

Union of valid frame type byte values.

```typescript
FrameType
```

### `TcpServer`

Handle for a running TCP server with listen and close controls.

```typescript
TcpServer
```

**Members:**

- `listen` — Begin listening for incoming connections.
- `close` — Close the server and stop accepting new connections.

### `TcpServerOptions`

Configuration for creating a TCP-based IPC server.

```typescript
TcpServerOptions
```

**Members:**

- `host` — Hostname or IP address to bind the server to.
- `port` — TCP port number to listen on.
- `onCommand` — Callback invoked for each incoming IPC request with command name and parameters.
- `logger` — Logger instance for connection-level error and debug messages.

### `DaemonState`

Union of lifecycle states a daemon can be in.

```typescript
DaemonState
```

### `Daemon`

Public interface for controlling a background daemon process.

```typescript
Daemon
```

**Members:**

- `state` — Current lifecycle state of the daemon.
- `paths` — Resolved filesystem paths for daemon data, config, logs, etc.
- `registry` — Service registry managing all registered services.
- `start` — Start the daemon: acquire PID lock, start services, and begin listening.
- `stop` — Stop the daemon gracefully, executing all registered shutdown steps.
- `health` — Return a health snapshot of the daemon and all its services.

### `DaemonOptions`

Configuration options for creating a daemon instance.

```typescript
DaemonOptions
```

**Members:**

- `name` — Unique name identifying this daemon, used for path resolution and logging.
- `config` — Daemon configuration including host, port, log level, and grace period.
- `services` — Services to register and manage within the daemon lifecycle.
- `logger` — Optional logger override.

### `ExitCode`

Union type of all valid process exit code values.

```typescript
ExitCode
```

### `OutputHandler`

Dual-mode output handler for CLI commands.

```typescript
OutputHandler
```

**Members:**

- `success` — Write a success result to stdout (JSON or formatted text).
- `error` — Write an error with code, message, and optional context to stdout/stderr.
- `info` — Write an informational message to stderr (suppressed in JSON mode).
- `exit` — Terminate the process with the given exit code.

### `ZodCommandOptions`

Options for building a Citty command backed by a Zod schema.

```typescript
ZodCommandOptions
```

**Members:**

- `name` — Command name shown in CLI help output.
- `description` — Human-readable description of what the command does.
- `inputSchema` — Zod object schema used to validate and parse CLI arguments.
- `handler` — Async handler invoked with the Zod-validated input, returning a Result.

### `CliAppOptions`

Configuration options for assembling a CLI application.

```typescript
CliAppOptions
```

**Members:**

- `name` — Application name used in help text and daemon path resolution.
- `version` — Semantic version string displayed by the `version` subcommand.
- `description` — Human-readable description shown in CLI help output.
- `commands` — Additional subcommands to register alongside built-in daemon commands.
- `services` — Services to register with the daemon for lifecycle management.
- `defaultConfig` — Partial daemon config overrides merged with schema defaults.

### `DiscoveredSchema`

A schema discovered from the contracts package.

```typescript
DiscoveredSchema
```

**Members:**

- `domain` — The domain the schema belongs to (e.g. `"core"`).
- `name` — The short name of the schema (e.g. `"Error"`).
- `qualifiedName` — The fully qualified name in `domain.name` format.
- `schema` — The Zod schema instance.
- `filePath` — The relative file path where the schema was discovered.

### `GeneratedJsonSchema`

A JSON Schema generated from a discovered Zod schema.

```typescript
GeneratedJsonSchema
```

**Members:**

- `qualifiedName` — The fully qualified name in `domain.name` format.
- `domain` — The domain this schema belongs to.
- `name` — The short name of the schema.
- `filePath` — The relative file path of the generated JSON Schema file.
- `schema` — The JSON Schema object with projectOS metadata.

### `PipelineResult`

Result of a completed codegen pipeline run.

```typescript
PipelineResult
```

**Members:**

- `schemas` — The discovered Zod schemas from the contracts package.
- `jsonSchemas` — The generated JSON Schema files produced from the discovered schemas.
- `sdkBarrelPath` — The file path of the generated SDK barrel module.

### `PipelineOptions`

Options that control the codegen pipeline execution.

```typescript
PipelineOptions
```

**Members:**

- `rootDir` — The root directory of the projectOS monorepo.
- `stage` — Which pipeline stage to run.

### `MessageType`

Inferred TypeScript type for the MessageType schema.

```typescript
"request" | "response" | "event"
```

### `IpcRequest`

Inferred TypeScript type for the IpcRequest schema.

```typescript
{ id: string; command: string; params: Record<string, unknown>; timestamp: string; }
```

### `IpcResponse`

Inferred TypeScript type for the IpcResponse schema.

```typescript
{ id: string; ok: boolean; duration: number; result?: unknown; error?: { code: string; message: string; suggestion?: string | undefined; context?: Record<string, unknown> | undefined; } | undefined; }
```

### `IpcEvent`

Inferred TypeScript type for the IpcEvent schema.

```typescript
{ type: string; data: unknown; timestamp: string; }
```

### `DaemonConfig`

Inferred TypeScript type for the DaemonConfig schema.

```typescript
{ host: string; port: number; logLevel: "error" | "trace" | "debug" | "info" | "warn" | "fatal"; gracePeriod: number; }
```

### `CliConfig`

Inferred TypeScript type for the CliConfig schema.

```typescript
{ json: boolean; quiet: boolean; verbose: boolean; timeout: number; socket?: string | undefined; }
```

### `ServiceStatus`

Inferred TypeScript type for the ServiceStatus schema.

```typescript
"error" | "initializing" | "running" | "stopped"
```

### `ServiceHealth`

Inferred TypeScript type for the ServiceHealth schema.

```typescript
{ name: string; status: "error" | "initializing" | "running" | "stopped"; lastCheck?: string | undefined; message?: string | undefined; metadata?: Record<string, unknown> | undefined; }
```

### `DaemonHealth`

Inferred TypeScript type for the DaemonHealth schema.

```typescript
{ status: "healthy" | "degraded" | "unhealthy"; pid: number; uptime: number; services: { name: string; status: "error" | "initializing" | "running" | "stopped"; lastCheck?: string | undefined; message?: string | undefined; metadata?: Record<string, unknown> | undefined; }[]; memory: { heapUsed: number; heapTotal: number; rss: number; }; }
```

### `ServiceInfo`

Inferred TypeScript type for the ServiceInfo schema.

```typescript
{ name: string; description: string; dependencies: string[]; enabled: boolean; }
```

### `ServiceCommand`

Inferred TypeScript type for the ServiceCommand schema.

```typescript
{ path: string; description: string; service: string; requiresDaemon: boolean; }
```

### `TransportType`

Inferred TypeScript type for the TransportType schema.

```typescript
"tcp" | "unix-socket" | "named-pipe"
```

### `ServerCapabilities`

Inferred TypeScript type for the ServerCapabilities schema.

```typescript
{ version: string; commands: string[]; services: string[]; transport: "tcp" | "unix-socket" | "named-pipe"; host: string; port: number; }
```

### `ErrorCode`

Inferred TypeScript type for the ErrorCode schema.

```typescript
"VALIDATION" | "UNKNOWN" | "NOT_FOUND" | "UNAUTHORIZED" | "FORBIDDEN" | "CONFLICT" | "TIMEOUT" | "IO_ERROR" | "CONFIG_ERROR" | "RATE_LIMITED"
```

### `ErrorEnvelope`

Inferred TypeScript type for the ErrorEnvelope schema.

```typescript
{ code: "VALIDATION" | "UNKNOWN" | "NOT_FOUND" | "UNAUTHORIZED" | "FORBIDDEN" | "CONFLICT" | "TIMEOUT" | "IO_ERROR" | "CONFIG_ERROR" | "RATE_LIMITED"; message: string; context?: Record<string, unknown> | undefined; cause?: string | undefined; timestamp?: string | undefined; }
```

### `ValidationError`

Inferred TypeScript type for the ValidationError schema.

```typescript
{ code: "VALIDATION"; message: string; field: string; expected?: string | undefined; received?: string | undefined; }
```

### `ValidationResult`

Inferred TypeScript type for the ValidationResult schema.

```typescript
{ valid: boolean; errors: { code: "VALIDATION"; message: string; field: string; expected?: string | undefined; received?: string | undefined; }[]; }
```

### `Id`

Inferred TypeScript type for the Id schema.

```typescript
string
```

### `Timestamps`

Inferred TypeScript type for the Timestamps schema.

```typescript
{ createdAt: string; updatedAt: string; }
```

### `SoftDeletable`

Inferred TypeScript type for the SoftDeletable schema.

```typescript
{ deletedAt: string | null; }
```

### `AuditMeta`

Inferred TypeScript type for the AuditMeta schema.

```typescript
{ createdAt: string; updatedAt: string; createdBy: string; updatedBy: string; }
```

### `Versioned`

Inferred TypeScript type for the Versioned schema.

```typescript
{ version: number; }
```

### `OffsetPagination`

Inferred TypeScript type for the OffsetPagination schema.

```typescript
{ offset: number; limit: number; }
```

### `CursorPagination`

Inferred TypeScript type for the CursorPagination schema.

```typescript
{ limit: number; direction: "forward" | "backward"; cursor?: string | undefined; }
```

### `PageInfo`

Inferred TypeScript type for the PageInfo schema.

```typescript
{ hasNextPage: boolean; hasPreviousPage: boolean; startCursor?: string | undefined; endCursor?: string | undefined; totalCount?: number | undefined; }
```

### `ResultOk`

Inferred TypeScript type for the ResultOk schema.

```typescript
{ ok: true; value: unknown; }
```

### `ResultErr`

Inferred TypeScript type for the ResultErr schema.

```typescript
{ ok: false; error: { code: string; message: string; context?: Record<string, unknown> | undefined; }; }
```

### `Result`

Inferred TypeScript type for the Result schema.

```typescript
{ ok: true; value: unknown; } | { ok: false; error: { code: string; message: string; context?: Record<string, unknown> | undefined; }; }
```

### `ErrorCodeValue`

Structured error codes for categorizing IO operation failures.

```typescript
ErrorCodeValue
```

### `Result`

A discriminated union representing either a successful value or an error.

```typescript
Result<T, E>
```

### `ConfigOptions`

Options for loading and validating configuration from environment variables.

```typescript
ConfigOptions<T>
```

**Members:**

- `name` — The configuration namespace name, used to derive the default env prefix.
- `schema` — The Zod schema used to validate the merged configuration.
- `defaults` — Default values to use when environment variables are not set.
- `envPrefix` — The prefix for environment variable names (e.g. `'APP'` maps `dbHost` to `APP_DB_HOST`).
- `env` — A custom environment variable source to read from instead of `process.env`.

### `Context`

A request-scoped context carrying an identifier, timing, and arbitrary metadata.

```typescript
Context
```

**Members:**

- `id` — The unique identifier for this context instance.
- `name` — A human-readable name describing the operation or scope.
- `startedAt` — The timestamp when this context was created.
- `metadata` — A key-value store for arbitrary metadata carried through the context.
- `set` — Stores a value in the metadata map under the given key.
- `get` — Retrieves a value from the metadata map by key.
- `elapsed` — Returns the number of milliseconds elapsed since the context was created.

### `Environment`

The set of recognized runtime environments.

```typescript
Environment
```

### `LogLevel`

Severity levels for log messages, ordered from most to least verbose.

```typescript
LogLevel
```

### `Logger`

Structured logging interface with level methods and child logger support.

```typescript
Logger
```

**Members:**

- `trace` — Logs a message at the `trace` level.
- `debug` — Logs a message at the `debug` level.
- `info` — Logs a message at the `info` level.
- `warn` — Logs a message at the `warn` level.
- `error` — Logs a message at the `error` level.
- `fatal` — Logs a message at the `fatal` level.
- `child` — Creates a child logger with additional bound context fields.

### `LoggerOptions`

Configuration options for creating a Logger instance.

```typescript
LoggerOptions
```

**Members:**

- `level` — The minimum log level to emit.
- `name` — A name to include in each log entry for identification.
- `pretty` — Whether to enable pretty-printed, colorized output for development.

### `IO`

The top-level IO facade providing logging, environment detection, and context creation.

```typescript
IO
```

**Members:**

- `logger` — The structured logger instance configured for the current environment.
- `env` — The detected or explicitly set runtime environment.
- `createContext` — Creates a new request-scoped Context with the given name.

### `IOOptions`

Configuration options for creating an IO instance.

```typescript
IOOptions
```

**Members:**

- `name` — A name to identify this IO instance in log output.
- `logger` — Logger configuration overrides.
- `env` — An explicit environment to use instead of auto-detecting from `NODE_ENV`.

## Classes

### `IOError`

Structured error class that carries a machine-readable code and optional context.

```typescript
typeof IOError
```

**Members:**

- `code` — The machine-readable error category code.
- `context` — Arbitrary diagnostic metadata attached to this error.
- `cause` — The underlying error that caused this one, if any.
- `toJSON` — Serializes this error to a plain object suitable for JSON output.

```typescript
const error = new IOError('NOT_FOUND', 'User not found', {
  context: { userId: '123' },
});
console.log(error.code);    // 'NOT_FOUND'
console.log(error.context); // { userId: '123' }
```

## Constants

### `codegenCommand`

CLI command that runs the codegen pipeline to convert Zod schemas to JSON Schema and SDK barrel exports.

```typescript
import("citty").CommandDef<{ stage: { type: "string"; description: string; default: string; }; json: { type: "boolean"; description: string; default: false; }; }>
```

### `devCommand`

CLI command that starts the projectOS development daemon in the foreground.

```typescript
import("citty").CommandDef<{ port: { type: "string"; description: string; }; json: { type: "boolean"; description: string; default: false; }; }>
```

### `initCommand`

CLI command that scaffolds a new projectOS project.

```typescript
import("citty").CommandDef<{ name: { type: "positional"; description: string; required: true; }; type: { type: "string"; description: string; default: string; }; description: { type: "string"; description: string; default: string; }; domains: { type: "string"; description: string; default: string; }; framework: { type: "string"; description: string; default: string; }; path: { type: "string"; description: string; }; json: { type: "boolean"; description: string; default: false; }; }>
```

### `manifestCommand`

CLI command that regenerates the `projectos.manifest.json` file from discovered packages.

```typescript
import("citty").CommandDef<{ json: { type: "boolean"; description: string; default: false; }; }>
```

### `validateCommand`

CLI command that runs TypeScript type-checking on the project for compile errors.

```typescript
import("citty").CommandDef<{ json: { type: "boolean"; description: string; default: false; }; }>
```

### `MSG_REQUEST`

Frame type byte indicating a request message (`0x01`).

```typescript
1
```

### `MSG_RESPONSE`

Frame type byte indicating a response message (`0x02`).

```typescript
2
```

### `MSG_EVENT`

Frame type byte indicating an event message (`0x03`).

```typescript
3
```

### `EXIT_CODES`

Standard process exit codes used across CLI commands.

```typescript
{ readonly SUCCESS: 0; readonly ERROR: 1; readonly VALIDATION: 2; readonly DAEMON_NOT_RUNNING: 3; readonly CONNECTION_TIMEOUT: 4; readonly SERVICE_ERROR: 5; readonly COMMAND_NOT_FOUND: 127; }
```

### `MessageType`

IPC message type enum schema.

```typescript
z.ZodEnum<{ request: "request"; response: "response"; event: "event"; }>
```

### `IpcRequest`

IPC request envelope sent from CLI to daemon.

```typescript
z.ZodObject<{ id: z.ZodString; command: z.ZodString; params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>; timestamp: z.ZodString; }, z.core.$strip>
```

### `IpcResponse`

IPC response envelope sent from daemon to CLI.

```typescript
z.ZodObject<{ id: z.ZodString; ok: z.ZodBoolean; result: z.ZodOptional<z.ZodUnknown>; error: z.ZodOptional<z.ZodObject<{ code: z.ZodString; message: z.ZodString; suggestion: z.ZodOptional<z.ZodString>; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>>; duration: z.ZodNumber; }, z.core.$strip>
```

### `IpcEvent`

Push event from daemon to connected clients.

```typescript
z.ZodObject<{ type: z.ZodString; data: z.ZodUnknown; timestamp: z.ZodString; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the command module.

```typescript
{ readonly MessageType: z.ZodEnum<{ request: "request"; response: "response"; event: "event"; }>; readonly IpcRequest: z.ZodObject<{ id: z.ZodString; command: z.ZodString; params: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnknown>>; timestamp: z.ZodString; }, z.core.$strip>; readonly IpcResponse: z.ZodObject<{ id: z.ZodString; ok: z.ZodBoolean; result: z.ZodOptional<z.ZodUnknown>; error: z.ZodOptional<z.ZodObject<{ code: z.ZodString; message: z.ZodString; suggestion: z.ZodOptional<z.ZodString>; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>>; duration: z.ZodNumber; }, z.core.$strip>; readonly IpcEvent: z.ZodObject<{ type: z.ZodString; data: z.ZodUnknown; timestamp: z.ZodString; }, z.core.$strip>; }
```

### `DaemonConfig`

Daemon configuration schema.

```typescript
z.ZodObject<{ host: z.ZodDefault<z.ZodString>; port: z.ZodDefault<z.ZodNumber>; logLevel: z.ZodDefault<z.ZodEnum<{ error: "error"; trace: "trace"; debug: "debug"; info: "info"; warn: "warn"; fatal: "fatal"; }>>; gracePeriod: z.ZodDefault<z.ZodNumber>; }, z.core.$strip>
```

### `CliConfig`

CLI runtime configuration from global flags.

```typescript
z.ZodObject<{ json: z.ZodDefault<z.ZodBoolean>; quiet: z.ZodDefault<z.ZodBoolean>; verbose: z.ZodDefault<z.ZodBoolean>; timeout: z.ZodDefault<z.ZodNumber>; socket: z.ZodOptional<z.ZodString>; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the config module.

```typescript
{ readonly DaemonConfig: z.ZodObject<{ host: z.ZodDefault<z.ZodString>; port: z.ZodDefault<z.ZodNumber>; logLevel: z.ZodDefault<z.ZodEnum<{ error: "error"; trace: "trace"; debug: "debug"; info: "info"; warn: "warn"; fatal: "fatal"; }>>; gracePeriod: z.ZodDefault<z.ZodNumber>; }, z.core.$strip>; readonly CliConfig: z.ZodObject<{ json: z.ZodDefault<z.ZodBoolean>; quiet: z.ZodDefault<z.ZodBoolean>; verbose: z.ZodDefault<z.ZodBoolean>; timeout: z.ZodDefault<z.ZodNumber>; socket: z.ZodOptional<z.ZodString>; }, z.core.$strip>; }
```

### `ServiceStatus`

Current state of a service enum schema.

```typescript
z.ZodEnum<{ error: "error"; initializing: "initializing"; running: "running"; stopped: "stopped"; }>
```

### `ServiceHealth`

Health report for a single service.

```typescript
z.ZodObject<{ name: z.ZodString; status: z.ZodEnum<{ error: "error"; initializing: "initializing"; running: "running"; stopped: "stopped"; }>; lastCheck: z.ZodOptional<z.ZodString>; message: z.ZodOptional<z.ZodString>; metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>
```

### `DaemonHealth`

Full daemon health report schema.

```typescript
z.ZodObject<{ status: z.ZodEnum<{ healthy: "healthy"; degraded: "degraded"; unhealthy: "unhealthy"; }>; pid: z.ZodNumber; uptime: z.ZodNumber; services: z.ZodArray<z.ZodObject<{ name: z.ZodString; status: z.ZodEnum<{ error: "error"; initializing: "initializing"; running: "running"; stopped: "stopped"; }>; lastCheck: z.ZodOptional<z.ZodString>; message: z.ZodOptional<z.ZodString>; metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>>; memory: z.ZodObject<{ heapUsed: z.ZodNumber; heapTotal: z.ZodNumber; rss: z.ZodNumber; }, z.core.$strip>; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the health module.

```typescript
{ readonly ServiceStatus: z.ZodEnum<{ error: "error"; initializing: "initializing"; running: "running"; stopped: "stopped"; }>; readonly ServiceHealth: z.ZodObject<{ name: z.ZodString; status: z.ZodEnum<{ error: "error"; initializing: "initializing"; running: "running"; stopped: "stopped"; }>; lastCheck: z.ZodOptional<z.ZodString>; message: z.ZodOptional<z.ZodString>; metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>; readonly DaemonHealth: z.ZodObject<{ status: z.ZodEnum<{ healthy: "healthy"; degraded: "degraded"; unhealthy: "unhealthy"; }>; pid: z.ZodNumber; uptime: z.ZodNumber; services: z.ZodArray<z.ZodObject<{ name: z.ZodString; status: z.ZodEnum<{ error: "error"; initializing: "initializing"; running: "running"; stopped: "stopped"; }>; lastCheck: z.ZodOptional<z.ZodString>; message: z.ZodOptional<z.ZodString>; metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>>; memory: z.ZodObject<{ heapUsed: z.ZodNumber; heapTotal: z.ZodNumber; rss: z.ZodNumber; }, z.core.$strip>; }, z.core.$strip>; }
```

### `ServiceInfo`

Metadata about a registered service.

```typescript
z.ZodObject<{ name: z.ZodString; description: z.ZodString; dependencies: z.ZodDefault<z.ZodArray<z.ZodString>>; enabled: z.ZodDefault<z.ZodBoolean>; }, z.core.$strip>
```

### `ServiceCommand`

A command registered by a service.

```typescript
z.ZodObject<{ path: z.ZodString; description: z.ZodString; service: z.ZodString; requiresDaemon: z.ZodDefault<z.ZodBoolean>; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the service module.

```typescript
{ readonly ServiceInfo: z.ZodObject<{ name: z.ZodString; description: z.ZodString; dependencies: z.ZodDefault<z.ZodArray<z.ZodString>>; enabled: z.ZodDefault<z.ZodBoolean>; }, z.core.$strip>; readonly ServiceCommand: z.ZodObject<{ path: z.ZodString; description: z.ZodString; service: z.ZodString; requiresDaemon: z.ZodDefault<z.ZodBoolean>; }, z.core.$strip>; }
```

### `TransportType`

IPC transport type enum schema.

```typescript
z.ZodEnum<{ tcp: "tcp"; "unix-socket": "unix-socket"; "named-pipe": "named-pipe"; }>
```

### `ServerCapabilities`

Daemon capability advertisement schema.

```typescript
z.ZodObject<{ version: z.ZodString; commands: z.ZodArray<z.ZodString>; services: z.ZodArray<z.ZodString>; transport: z.ZodEnum<{ tcp: "tcp"; "unix-socket": "unix-socket"; "named-pipe": "named-pipe"; }>; host: z.ZodString; port: z.ZodNumber; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the transport module.

```typescript
{ readonly TransportType: z.ZodEnum<{ tcp: "tcp"; "unix-socket": "unix-socket"; "named-pipe": "named-pipe"; }>; readonly ServerCapabilities: z.ZodObject<{ version: z.ZodString; commands: z.ZodArray<z.ZodString>; services: z.ZodArray<z.ZodString>; transport: z.ZodEnum<{ tcp: "tcp"; "unix-socket": "unix-socket"; "named-pipe": "named-pipe"; }>; host: z.ZodString; port: z.ZodNumber; }, z.core.$strip>; }
```

### `ErrorCode`

Enumeration of standard error codes used across projectOS.

```typescript
z.ZodEnum<{ VALIDATION: "VALIDATION"; UNKNOWN: "UNKNOWN"; NOT_FOUND: "NOT_FOUND"; UNAUTHORIZED: "UNAUTHORIZED"; FORBIDDEN: "FORBIDDEN"; CONFLICT: "CONFLICT"; TIMEOUT: "TIMEOUT"; IO_ERROR: "IO_ERROR"; CONFIG_ERROR: "CONFIG_ERROR"; RATE_LIMITED: "RATE_LIMITED"; }>
```

### `ErrorEnvelope`

Standardized error envelope used across all projectOS packages.

```typescript
z.ZodObject<{ code: z.ZodEnum<{ VALIDATION: "VALIDATION"; UNKNOWN: "UNKNOWN"; NOT_FOUND: "NOT_FOUND"; UNAUTHORIZED: "UNAUTHORIZED"; FORBIDDEN: "FORBIDDEN"; CONFLICT: "CONFLICT"; TIMEOUT: "TIMEOUT"; IO_ERROR: "IO_ERROR"; CONFIG_ERROR: "CONFIG_ERROR"; RATE_LIMITED: "RATE_LIMITED"; }>; message: z.ZodString; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; cause: z.ZodOptional<z.ZodString>; timestamp: z.ZodOptional<z.ZodString>; }, z.core.$strip>
```

### `ValidationError`

Field-level validation error schema.

```typescript
z.ZodObject<{ code: z.ZodLiteral<"VALIDATION">; message: z.ZodString; field: z.ZodString; expected: z.ZodOptional<z.ZodString>; received: z.ZodOptional<z.ZodString>; }, z.core.$strip>
```

### `ValidationResult`

Result of validating input against a schema.

```typescript
z.ZodObject<{ valid: z.ZodBoolean; errors: z.ZodArray<z.ZodObject<{ code: z.ZodLiteral<"VALIDATION">; message: z.ZodString; field: z.ZodString; expected: z.ZodOptional<z.ZodString>; received: z.ZodOptional<z.ZodString>; }, z.core.$strip>>; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the error module.

```typescript
{ readonly ErrorCode: z.ZodEnum<{ VALIDATION: "VALIDATION"; UNKNOWN: "UNKNOWN"; NOT_FOUND: "NOT_FOUND"; UNAUTHORIZED: "UNAUTHORIZED"; FORBIDDEN: "FORBIDDEN"; CONFLICT: "CONFLICT"; TIMEOUT: "TIMEOUT"; IO_ERROR: "IO_ERROR"; CONFIG_ERROR: "CONFIG_ERROR"; RATE_LIMITED: "RATE_LIMITED"; }>; readonly ErrorEnvelope: z.ZodObject<{ code: z.ZodEnum<{ VALIDATION: "VALIDATION"; UNKNOWN: "UNKNOWN"; NOT_FOUND: "NOT_FOUND"; UNAUTHORIZED: "UNAUTHORIZED"; FORBIDDEN: "FORBIDDEN"; CONFLICT: "CONFLICT"; TIMEOUT: "TIMEOUT"; IO_ERROR: "IO_ERROR"; CONFIG_ERROR: "CONFIG_ERROR"; RATE_LIMITED: "RATE_LIMITED"; }>; message: z.ZodString; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; cause: z.ZodOptional<z.ZodString>; timestamp: z.ZodOptional<z.ZodString>; }, z.core.$strip>; readonly ValidationError: z.ZodObject<{ code: z.ZodLiteral<"VALIDATION">; message: z.ZodString; field: z.ZodString; expected: z.ZodOptional<z.ZodString>; received: z.ZodOptional<z.ZodString>; }, z.core.$strip>; readonly ValidationResult: z.ZodObject<{ valid: z.ZodBoolean; errors: z.ZodArray<z.ZodObject<{ code: z.ZodLiteral<"VALIDATION">; message: z.ZodString; field: z.ZodString; expected: z.ZodOptional<z.ZodString>; received: z.ZodOptional<z.ZodString>; }, z.core.$strip>>; }, z.core.$strip>; }
```

### `Id`

UUID v4 identifier schema.

```typescript
z.ZodString
```

### `Timestamps`

Standard creation and modification timestamps schema.

```typescript
z.ZodObject<{ createdAt: z.ZodString; updatedAt: z.ZodString; }, z.core.$strip>
```

### `SoftDeletable`

Soft-delete marker schema.

```typescript
z.ZodObject<{ deletedAt: z.ZodNullable<z.ZodString>; }, z.core.$strip>
```

### `AuditMeta`

Audit trail with actor information schema.

```typescript
z.ZodObject<{ createdAt: z.ZodString; updatedAt: z.ZodString; createdBy: z.ZodString; updatedBy: z.ZodString; }, z.core.$strip>
```

### `Versioned`

Optimistic concurrency version field schema.

```typescript
z.ZodObject<{ version: z.ZodNumber; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the metadata module.

```typescript
{ readonly Id: z.ZodString; readonly Timestamps: z.ZodObject<{ createdAt: z.ZodString; updatedAt: z.ZodString; }, z.core.$strip>; readonly SoftDeletable: z.ZodObject<{ deletedAt: z.ZodNullable<z.ZodString>; }, z.core.$strip>; readonly AuditMeta: z.ZodObject<{ createdAt: z.ZodString; updatedAt: z.ZodString; createdBy: z.ZodString; updatedBy: z.ZodString; }, z.core.$strip>; readonly Versioned: z.ZodObject<{ version: z.ZodNumber; }, z.core.$strip>; }
```

### `OffsetPagination`

Offset-based pagination parameters schema.

```typescript
z.ZodObject<{ offset: z.ZodDefault<z.ZodNumber>; limit: z.ZodDefault<z.ZodNumber>; }, z.core.$strip>
```

### `CursorPagination`

Cursor-based pagination parameters schema.

```typescript
z.ZodObject<{ cursor: z.ZodOptional<z.ZodString>; limit: z.ZodDefault<z.ZodNumber>; direction: z.ZodDefault<z.ZodEnum<{ forward: "forward"; backward: "backward"; }>>; }, z.core.$strip>
```

### `PageInfo`

Pagination metadata returned with paginated results.

```typescript
z.ZodObject<{ hasNextPage: z.ZodBoolean; hasPreviousPage: z.ZodBoolean; startCursor: z.ZodOptional<z.ZodString>; endCursor: z.ZodOptional<z.ZodString>; totalCount: z.ZodOptional<z.ZodNumber>; }, z.core.$strip>
```

### `__schemas`

Internal schema map for the pagination module.

```typescript
{ readonly OffsetPagination: z.ZodObject<{ offset: z.ZodDefault<z.ZodNumber>; limit: z.ZodDefault<z.ZodNumber>; }, z.core.$strip>; readonly CursorPagination: z.ZodObject<{ cursor: z.ZodOptional<z.ZodString>; limit: z.ZodDefault<z.ZodNumber>; direction: z.ZodDefault<z.ZodEnum<{ forward: "forward"; backward: "backward"; }>>; }, z.core.$strip>; readonly PageInfo: z.ZodObject<{ hasNextPage: z.ZodBoolean; hasPreviousPage: z.ZodBoolean; startCursor: z.ZodOptional<z.ZodString>; endCursor: z.ZodOptional<z.ZodString>; totalCount: z.ZodOptional<z.ZodNumber>; }, z.core.$strip>; }
```

### `ResultOk`

Successful result envelope schema.

```typescript
z.ZodObject<{ ok: z.ZodLiteral<true>; value: z.ZodUnknown; }, z.core.$strip>
```

### `ResultErr`

Error result envelope schema.

```typescript
z.ZodObject<{ ok: z.ZodLiteral<false>; error: z.ZodObject<{ code: z.ZodString; message: z.ZodString; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>; }, z.core.$strip>
```

### `Result`

Discriminated union result type schema.

```typescript
z.ZodDiscriminatedUnion<[z.ZodObject<{ ok: z.ZodLiteral<true>; value: z.ZodUnknown; }, z.core.$strip>, z.ZodObject<{ ok: z.ZodLiteral<false>; error: z.ZodObject<{ code: z.ZodString; message: z.ZodString; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>; }, z.core.$strip>], "ok">
```

### `__schemas`

Internal schema map for the result module.

```typescript
{ readonly ResultOk: z.ZodObject<{ ok: z.ZodLiteral<true>; value: z.ZodUnknown; }, z.core.$strip>; readonly ResultErr: z.ZodObject<{ ok: z.ZodLiteral<false>; error: z.ZodObject<{ code: z.ZodString; message: z.ZodString; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>; }, z.core.$strip>; readonly Result: z.ZodDiscriminatedUnion<[z.ZodObject<{ ok: z.ZodLiteral<true>; value: z.ZodUnknown; }, z.core.$strip>, z.ZodObject<{ ok: z.ZodLiteral<false>; error: z.ZodObject<{ code: z.ZodString; message: z.ZodString; context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>; }, z.core.$strip>; }, z.core.$strip>], "ok">; }
```

### `schemaRegistry`

Schema registry — maps domain-qualified names to Zod schemas. Used by the codegen pipeline to discover and process all schemas.  Keys follow the pattern: `{domain}.{SchemaName}` Example: `core.ErrorCode`, `core.Result`

```typescript
Record<string, ZodType<unknown, unknown, import("zod/v4/core").$ZodTypeInternals<unknown, unknown>>>
```
