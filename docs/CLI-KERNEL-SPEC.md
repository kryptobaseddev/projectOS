# CLI Kernel Specification

> Single Source of Truth for building modern CLI applications with daemon, server, and service architectures. Designed for AI/LLM agents to generate deterministically from natural language.

**Version:** 0.1.0
**Status:** DRAFT
**Scope:** ProjectOS extension — repeatable kernel for any CLI-based application

---

## Table of Contents

1. [Core Concepts](#1-core-concepts)
2. [Architecture Layers](#2-architecture-layers)
3. [Contract-First CLI Design](#3-contract-first-cli-design)
4. [Command Structure](#4-command-structure)
5. [Daemon Architecture](#5-daemon-architecture)
6. [Server Pattern](#6-server-pattern)
7. [Service System](#7-service-system)
8. [IPC & Communication](#8-ipc--communication)
9. [Process Lifecycle](#9-process-lifecycle)
10. [Configuration System](#10-configuration-system)
11. [Plugin & Extension System](#11-plugin--extension-system)
12. [Output & Observability](#12-output--observability)
13. [Cross-Platform Considerations](#13-cross-platform-considerations)
14. [AI/LLM Agent Optimization](#14-aillm-agent-optimization)
15. [ProjectOS Integration](#15-projectos-integration)
16. [Generation Pipeline](#16-generation-pipeline)
17. [Reference Implementations](#17-reference-implementations)
18. [CLI Framework Recommendation](#18-cli-framework-recommendation)
19. [Backend Communication Patterns](#19-backend-communication-patterns)

---

## 1. Core Concepts

### Terminology

| Term | Definition | Analogy |
|------|-----------|---------|
| **CLI** | The user-facing command parser. A thin front door that sends structured requests to a daemon or executes commands directly. | The remote control |
| **Daemon** | A long-running background process. Always on, no terminal required. Manages state and coordinates work. | An employee always on shift |
| **Server** | A daemon that listens for and responds to requests over a defined protocol (TCP, Unix socket, gRPC). | The waiter — takes orders, brings food |
| **Service** | A named capability that a daemon provides. One daemon may host multiple services. | "Table service", "dishwashing" |
| **Kernel** | The reusable core pattern: CLI + daemon + services + IPC. The template from which any CLI app can be generated. | The restaurant blueprint |

### Relationships

```
Every Server is a Daemon.
Not every Daemon is a Server.
A Service is what a Daemon provides.
A CLI is how a human (or agent) talks to a Daemon.
```

### The CLI + Daemon Pattern

```
┌──────────────────────────────────────────────────┐
│                  YOUR TERMINAL                     │
│                                                    │
│  $ mycli start                                     │
│    → Launches a DAEMON (background process)        │
│    → Daemon listens on a socket/port               │
│                                                    │
│  $ mycli status                                    │
│    → CLI sends a message to the daemon             │
│    → Daemon replies: "all good, 3 tasks done"      │
│    → CLI prints that to your screen                │
│                                                    │
│  $ mycli stop                                      │
│    → CLI tells the daemon to shut down             │
│    → Daemon cleans up and exits                    │
└──────────────────────────────────────────────────┘
```

The CLI is thin and stateless. The daemon is where state, logic, and coordination live.

### Real-World Examples

| Tool | CLI | Daemon | Communication |
|------|-----|--------|---------------|
| Docker | `docker` | `dockerd` | Unix socket `/var/run/docker.sock` |
| Kubernetes | `kubectl` | `kube-apiserver` | REST/gRPC over HTTPS |
| Tailscale | `tailscale` | `tailscaled` | Unix socket or localhost |
| systemd | `systemctl` | `systemd` (PID 1) | D-Bus |
| Nix | `nix` | `nix-daemon` | Unix socket |

---

## 2. Architecture Layers

Every CLI application generated from this kernel has five distinct layers:

```
┌─────────────────────────────────────────────────────────┐
│  Layer 5: CLI Surface                                    │
│  Command parsing, argument validation, output formatting │
├─────────────────────────────────────────────────────────┤
│  Layer 4: IPC Transport                                  │
│  Protocol encoding, request/response framing, retries    │
├─────────────────────────────────────────────────────────┤
│  Layer 3: Service Layer                                  │
│  Business logic, service registration, routing           │
├─────────────────────────────────────────────────────────┤
│  Layer 2: Daemon Core                                    │
│  Process lifecycle, signal handling, health checks        │
├─────────────────────────────────────────────────────────┤
│  Layer 1: Platform Glue                                  │
│  OS-specific: systemd/launchd/SCM, sockets/pipes, paths  │
└─────────────────────────────────────────────────────────┘
```

**Layer 1 (Platform Glue)** is the only layer that differs per OS. Everything else is cross-platform.

### Layer Dependency Rule

Each layer depends only on the layer directly below it. Never skip layers.

```
CLI Surface → IPC Transport → Service Layer → Daemon Core → Platform Glue
```

---

## 3. Contract-First CLI Design

### Principle

Every command, argument, response, and error is defined as a **schema** before any implementation exists. Schemas are the SSoT. CLI surface code, daemon handlers, IPC messages, documentation, and tests are all **derived** from schemas.

### Schema Anatomy (Zod)

```typescript
// packages/contracts/src/cli/{domain}/command.schema.ts

import { z } from 'zod';

/** Command input schema — defines what the CLI accepts */
export const StartServerInput = z.object({
  port: z.number().int().min(1).max(65535).default(9123)
    .describe('TCP port for the daemon to listen on'),
  host: z.string().default('127.0.0.1')
    .describe('Host address to bind'),
  daemonize: z.boolean().default(true)
    .describe('Run as background daemon (false = foreground)'),
}).describe('Start the daemon server');
export type StartServerInput = z.infer<typeof StartServerInput>;

/** Command output schema — defines what the CLI returns */
export const StartServerOutput = z.object({
  ok: z.literal(true),
  pid: z.number().int(),
  socket: z.string(),
  startedAt: z.string().datetime(),
}).describe('Server started successfully');
export type StartServerOutput = z.infer<typeof StartServerOutput>;

export const __schemas = { StartServerInput, StartServerOutput } as const;
```

### What Schemas Define

| Artifact | Derived From |
|----------|-------------|
| CLI arguments & flags | Input schema fields + `.describe()` |
| Argument validation | Zod `.parse()` at CLI boundary |
| IPC request payloads | Input schema serialized to JSON |
| IPC response payloads | Output schema |
| Error envelopes | `ErrorEnvelope` from `@projectos/contracts` |
| `--help` text | Schema `.describe()` strings |
| JSON output format | Output schema |
| OpenAPI / JSON Schema docs | Codegen from Zod → JSON Schema |
| Test fixtures | `z.mock()` or schema-driven generators |

### Schema Conventions

1. Every `.schema.ts` exports a `__schemas` record
2. Input schemas use `.default()` for optional args with sensible defaults
3. Every field has a `.describe()` — this becomes `--help` text and documentation
4. Output schemas always wrap in `Result<T, E>` pattern (ok/error discriminated union)
5. Error schemas use `ErrorEnvelope` from core contracts

---

## 4. Command Structure

### Command Hierarchy

```
mycli                          # Root command (group)
├── daemon                     # Daemon lifecycle group
│   ├── start                  # Start the daemon
│   ├── stop                   # Stop the daemon
│   ├── restart                # Restart the daemon
│   └── status                 # Check daemon health
├── service                    # Service management group
│   ├── list                   # List registered services
│   ├── enable <name>          # Enable a service
│   ├── disable <name>         # Disable a service
│   └── status <name>          # Check service health
├── config                     # Configuration group
│   ├── get <key>              # Get config value
│   ├── set <key> <value>      # Set config value
│   ├── list                   # Show all config
│   └── reset                  # Reset to defaults
├── {domain}                   # Domain-specific command groups
│   ├── {action}               # Domain actions
│   └── ...
└── version                    # Print version info
```

### Command Definition Pattern

Each command maps 1:1 to a schema pair (Input + Output):

```typescript
// Derived from schema — this is what codegen produces
interface CommandDefinition {
  name: string;                    // e.g., "daemon start"
  group: string;                   // e.g., "daemon"
  description: string;             // From schema .describe()
  inputSchema: z.ZodType;          // Validates CLI args
  outputSchema: z.ZodType;         // Validates response
  requiresDaemon: boolean;         // Does this command talk to the daemon?
  handler: 'local' | 'remote';    // Execute locally or send to daemon
}
```

### Command Routing

```
┌──────────────┐     ┌─────────────────────────┐
│  CLI Parser   │────→│  Is requiresDaemon?      │
└──────────────┘     └─────────────────────────┘
                          │              │
                         Yes             No
                          │              │
                          ▼              ▼
                     ┌─────────┐   ┌──────────┐
                     │ Send to  │   │ Execute  │
                     │ Daemon   │   │ Locally  │
                     │ via IPC  │   │          │
                     └─────────┘   └──────────┘
```

**Local commands:** `config get`, `version`, `daemon start` (the start command itself runs locally — it spawns the daemon)

**Remote commands:** Everything that queries or mutates daemon state routes through IPC to the daemon.

### Standard Flags (All Commands)

| Flag | Type | Default | Purpose |
|------|------|---------|---------|
| `--json` | boolean | false | Machine-readable JSON output |
| `--quiet` | boolean | false | Suppress non-essential output |
| `--verbose` | boolean | false | Detailed output for debugging |
| `--config` | string | auto | Path to config file |
| `--socket` | string | auto | Path to daemon socket |
| `--timeout` | number | 30000 | Request timeout in ms |

---

## 5. Daemon Architecture

### What a Daemon Does

1. **Runs in the background** — No terminal needed after startup
2. **Listens for messages** — From the CLI (or other programs) via IPC
3. **Manages state** — In-memory state, persistent state on disk
4. **Hosts services** — Business logic modules that do the actual work
5. **Handles lifecycle** — Startup, shutdown, restart, health monitoring

### Daemon Startup Sequence

```
1. Parse startup config (env vars, config file, CLI flags)
2. Acquire lock (write PID file, ensure single instance)
3. Initialize platform layer (socket/pipe creation)
4. Start core services (in dependency order)
5. Begin accepting IPC connections
6. Signal readiness (write to stdout, touch ready file)
7. Enter event loop
```

### Daemon Shutdown Sequence

```
1. Receive shutdown signal (SIGTERM, SIGINT, or IPC command)
2. Stop accepting new connections
3. Drain in-flight requests (grace period)
4. Shutdown services (reverse dependency order)
5. Persist state to disk if needed
6. Remove PID file and socket
7. Exit with code 0
```

### Single Instance Enforcement

```typescript
// PID file pattern
const pidFile = path.join(stateDir, 'daemon.pid');

async function acquireLock(): Promise<void> {
  if (await fileExists(pidFile)) {
    const pid = parseInt(await readFile(pidFile, 'utf-8'));
    if (isProcessRunning(pid)) {
      throw new Error(`Daemon already running (PID ${pid})`);
    }
    // Stale PID file — previous crash
    await unlink(pidFile);
  }
  await writeFile(pidFile, String(process.pid));
}
```

### State Management

| State Type | Storage | Lifecycle |
|-----------|---------|-----------|
| **Ephemeral** | In-memory | Lost on restart |
| **Session** | Temp file (JSON) | Survives restarts, cleared on clean shutdown |
| **Persistent** | Data directory | Survives everything |
| **Config** | Config file | User-managed, read on startup |

---

## 6. Server Pattern

A server is a daemon that accepts and responds to structured requests. The server pattern adds:

### Request/Response Protocol

```typescript
// Every IPC message follows this envelope
interface Request {
  id: string;            // Unique request ID (UUID)
  command: string;       // e.g., "service.list"
  params: unknown;       // Validated against input schema
  timestamp: string;     // ISO 8601
}

interface Response {
  id: string;            // Matches request ID
  ok: boolean;           // Success discriminator
  result?: unknown;      // Validated against output schema
  error?: {
    code: string;        // Machine-readable error code
    message: string;     // Human-readable description
    context?: Record<string, unknown>;
  };
  duration: number;      // Processing time in ms
}
```

### Server Capabilities

The server advertises its capabilities on startup:

```typescript
interface ServerCapabilities {
  version: string;
  commands: string[];        // Available command paths
  services: string[];        // Registered service names
  transport: 'tcp' | 'unix-socket' | 'named-pipe';
  healthEndpoint: string;    // Command for health checks
}
```

### Health Check

Every server implements a health endpoint:

```typescript
// mycli daemon status → sends health check
interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptime: number;              // Seconds since start
  services: {
    name: string;
    status: 'running' | 'stopped' | 'error';
    lastCheck: string;
  }[];
  memory: {
    heapUsed: number;
    heapTotal: number;
    rss: number;
  };
}
```

---

## 7. Service System

### What is a Service?

A service is a named, self-contained unit of business logic that the daemon hosts. Services:
- Have a defined lifecycle (init → start → running → stop → stopped)
- Declare dependencies on other services
- Register command handlers with the daemon
- Can be enabled/disabled independently

### Service Interface

```typescript
interface Service {
  /** Unique service name */
  name: string;

  /** Human-readable description */
  description: string;

  /** Services that must start before this one */
  dependencies: string[];

  /** Initialize the service (allocate resources) */
  init(context: ServiceContext): Promise<void>;

  /** Start accepting work */
  start(): Promise<void>;

  /** Stop accepting work, drain in-flight */
  stop(): Promise<void>;

  /** Clean up resources */
  destroy(): Promise<void>;

  /** Health check */
  health(): Promise<ServiceHealth>;

  /** Register command handlers */
  commands(): CommandDefinition[];
}
```

### Service Registry

The daemon maintains a registry of all services:

```typescript
interface ServiceRegistry {
  register(service: Service): void;
  get(name: string): Service | undefined;
  list(): ServiceInfo[];
  startAll(): Promise<void>;       // Respects dependency order
  stopAll(): Promise<void>;        // Reverse dependency order
  healthAll(): Promise<ServiceHealth[]>;
}
```

### Service Dependency Resolution

```
Services start in topological order of their dependency graph.
Services stop in reverse order.

Example:
  database (no deps)     → starts first
  cache (depends: database)  → starts second
  api (depends: database, cache) → starts third

Shutdown: api → cache → database
```

### Built-in Services

Every daemon generated from this kernel includes these base services:

| Service | Purpose |
|---------|---------|
| `health` | Health monitoring and status reporting |
| `config` | Runtime configuration management |
| `metrics` | Performance counters and observability |
| `scheduler` | Cron-like task scheduling |

Domain-specific services are added on top of these.

---

## 8. IPC & Communication

### Transport Options

| Transport | When to Use | Cross-Platform |
|-----------|-------------|----------------|
| **TCP (localhost:PORT)** | Default. Simple, works everywhere, debuggable. | Yes |
| **Unix socket** | Higher performance, file-permission security. | Linux + macOS only |
| **Named pipe** | Windows equivalent of Unix socket. | Windows only |
| **gRPC** | When you need streaming, strong typing, or multi-language clients. | Yes |

### Default: TCP on localhost

The kernel defaults to TCP on `127.0.0.1:PORT` because:
1. Identical code on all three platforms
2. Standard networking tools work for debugging (`curl`, `nc`)
3. Easy to wrap in TLS later if needed
4. No filesystem permission issues

### Message Framing (TCP/Socket)

```
┌────────────┬──────────────┬─────────────────┐
│ Length (4B) │ Type (1B)    │ Payload (JSON)  │
│ uint32 BE  │ 0x01=req     │ UTF-8 encoded   │
│            │ 0x02=res     │                 │
│            │ 0x03=event   │                 │
└────────────┴──────────────┴─────────────────┘
```

### Connection Lifecycle

```
CLI                              Daemon
 │                                  │
 │──── connect ──────────────────→  │
 │                                  │
 │──── Request {id, command} ────→  │
 │                                  │
 │  ←── Response {id, result} ────  │
 │                                  │
 │──── disconnect ───────────────→  │
 │                                  │
```

### Event Streaming (Optional)

For long-running operations, the daemon can push events:

```typescript
interface Event {
  type: string;           // e.g., "task.progress", "service.status"
  data: unknown;
  timestamp: string;
}
```

---

## 9. Process Lifecycle

### Daemon Management Strategies

#### Strategy 1: Foreground (Simplest)

The daemon runs as a regular foreground process. User manages it.

```bash
mycli daemon start          # Runs in foreground (blocks)
mycli daemon start &        # User backgrounds it
```

Best for: development, containers, process supervisors (systemd, pm2, Docker).

#### Strategy 2: Self-Daemonizing (Recommended)

The CLI binary forks itself into the background:

```bash
mycli daemon start          # Forks to background, returns immediately
mycli daemon status         # Checks if fork is alive (via PID file)
mycli daemon stop           # Sends shutdown signal to fork
```

Implementation:
```
1. CLI spawns a detached child process (same binary, different args)
2. Child writes PID to ~/.mycli/daemon.pid
3. Child writes socket path to ~/.mycli/daemon.sock
4. Parent waits for ready signal, then exits
```

#### Strategy 3: OS Service Registration

```bash
mycli service install       # Detects OS, writes service config
mycli service uninstall     # Removes service config
```

| OS | What it does |
|----|-------------|
| Linux | Writes `~/.config/systemd/user/mycli.service`, runs `systemctl --user enable` |
| macOS | Writes `~/Library/LaunchAgents/com.mycli.daemon.plist`, runs `launchctl load` |
| Windows | Registers with Service Control Manager via `sc.exe create` |

### Signal Handling

| Signal | Action |
|--------|--------|
| `SIGTERM` | Graceful shutdown (drain, cleanup, exit 0) |
| `SIGINT` | Same as SIGTERM |
| `SIGHUP` | Reload configuration without restart |
| `SIGUSR1` | Dump debug state to log |

### PID File Convention

```
Location: {stateDir}/daemon.pid
Format: Single line containing PID as decimal integer
Lifecycle: Created on start, removed on clean shutdown
Stale detection: Check if PID is actually running before assuming lock conflict
```

---

## 10. Configuration System

### Configuration Precedence (Highest to Lowest)

```
1. CLI flags            --port 8080
2. Environment vars     MYCLI_PORT=8080
3. Project config       ./mycli.config.json
4. User config          ~/.config/mycli/config.json
5. System config        /etc/mycli/config.json
6. Schema defaults      port: z.number().default(9123)
```

### Config Schema (Contract-First)

```typescript
// packages/contracts/src/cli/config.schema.ts

export const DaemonConfig = z.object({
  host: z.string().default('127.0.0.1')
    .describe('Host address for daemon to bind'),
  port: z.number().int().min(1).max(65535).default(9123)
    .describe('Port for daemon to listen on'),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info')
    .describe('Minimum log level'),
  stateDir: z.string().default('~/.mycli')
    .describe('Directory for PID files, sockets, and state'),
  gracePeriod: z.number().int().min(0).default(5000)
    .describe('Shutdown grace period in milliseconds'),
}).describe('Daemon configuration');
```

### Config File Format

JSON by default (aligns with ProjectOS convention):

```json
{
  "$schema": "https://projectos.dev/schemas/mycli-config.json",
  "host": "127.0.0.1",
  "port": 9123,
  "logLevel": "info"
}
```

### Environment Variable Mapping

Convention: `MYCLI_` prefix + SCREAMING_SNAKE_CASE

```
host       → MYCLI_HOST
port       → MYCLI_PORT
logLevel   → MYCLI_LOG_LEVEL
stateDir   → MYCLI_STATE_DIR
```

---

## 11. Plugin & Extension System

### Plugin Interface

```typescript
interface Plugin {
  /** Unique plugin name */
  name: string;

  /** Semver version */
  version: string;

  /** Services this plugin provides */
  services?: Service[];

  /** Additional commands this plugin adds */
  commands?: CommandDefinition[];

  /** Configuration schema extensions */
  configSchema?: z.ZodType;

  /** Called when plugin is loaded */
  activate(context: PluginContext): Promise<void>;

  /** Called when plugin is unloaded */
  deactivate(): Promise<void>;
}
```

### Plugin Discovery

Plugins are discovered from:
1. Built-in (compiled into the binary)
2. Local directory (`~/.mycli/plugins/`)
3. Package registry (npm: `@mycli/plugin-*`)

### Plugin Manifest

```json
{
  "name": "@mycli/plugin-scheduler",
  "version": "1.0.0",
  "description": "Cron-like task scheduler service",
  "services": ["scheduler"],
  "commands": ["schedule.*"],
  "configSchema": "./config.schema.ts"
}
```

---

## 12. Output & Observability

### Output Modes

Every command supports two output modes:

#### Human Mode (Default)

```
$ mycli daemon status
Daemon: running (PID 12345)
Uptime: 2h 15m
Services:
  api       running
  scheduler running
  cache     stopped
Memory: 45 MB
```

#### Machine Mode (`--json`)

```json
{
  "ok": true,
  "result": {
    "status": "healthy",
    "pid": 12345,
    "uptime": 8100,
    "services": [
      {"name": "api", "status": "running"},
      {"name": "scheduler", "status": "running"},
      {"name": "cache", "status": "stopped"}
    ],
    "memory": {"rss": 47185920}
  }
}
```

### Exit Codes

| Code | Meaning |
|------|---------|
| 0 | Success |
| 1 | General error |
| 2 | Invalid arguments / validation failure |
| 3 | Daemon not running (when command requires it) |
| 4 | Connection refused / timeout |
| 5 | Service-specific error |
| 126 | Command found but not executable |
| 127 | Command not found |

### Structured Logging

The daemon logs structured JSON to stderr (and optionally to file):

```json
{
  "level": "info",
  "time": "2026-04-03T12:00:00.000Z",
  "service": "api",
  "msg": "Request handled",
  "command": "task.list",
  "duration": 12,
  "requestId": "abc-123"
}
```

### Error Output Convention

Errors always include:
1. **code** — Machine-readable, dot-namespaced: `daemon.not_running`, `service.timeout`
2. **message** — Human-readable, actionable: "Daemon is not running. Start it with: mycli daemon start"
3. **context** — Optional structured data for debugging

---

## 13. Cross-Platform Considerations

### What is Identical Everywhere (95%)

- Daemon logic, service system, command routing
- CLI parsing, argument validation, output formatting
- TCP-based IPC (localhost:PORT)
- Request/response protocol
- Configuration loading and precedence
- Plugin system
- All business logic

### What Differs per OS (5%)

| Concern | Linux | macOS | Windows |
|---------|-------|-------|---------|
| State directory | `$XDG_STATE_HOME/mycli` | `~/Library/Application Support/mycli` | `%LOCALAPPDATA%\mycli` |
| Config directory | `$XDG_CONFIG_HOME/mycli` | `~/Library/Preferences/mycli` | `%APPDATA%\mycli` |
| Socket path | `/run/user/{uid}/mycli.sock` | `/tmp/mycli.sock` | `\\.\pipe\mycli` |
| Boot service | systemd unit | launchd plist | SCM registry |
| Signal handling | POSIX signals | POSIX signals | Windows events |
| Process forking | `fork()` | `fork()` | `CreateProcess()` |

### Platform Abstraction Layer

```typescript
// packages/cli-kernel/src/platform/index.ts

interface Platform {
  stateDir(): string;
  configDir(): string;
  socketPath(): string;
  daemonize(binary: string, args: string[]): Promise<number>;
  isRunning(pid: number): boolean;
  sendSignal(pid: number, signal: string): void;
  installService(config: ServiceConfig): Promise<void>;
  uninstallService(name: string): Promise<void>;
}

// Implementations
export const platform: Platform = process.platform === 'win32'
  ? new WindowsPlatform()
  : process.platform === 'darwin'
    ? new MacOSPlatform()
    : new LinuxPlatform();
```

---

## 14. AI/LLM Agent Optimization

### Why CLIs are the Best Interface for AI Agents

1. **Structured & composable** — Text commands match LLM output format
2. **Self-describing** — `--help` and `--json` provide automatic documentation
3. **Deterministic** — Same command produces same result
4. **Lightweight** — No GUI, no browser, minimal overhead
5. **Pipeable** — Output feeds into the next command

### The Eight Rules for Agent-Friendly CLIs

Based on research synthesis from InfoQ, RudderStack, CLI-Anything, Docker, kubectl, and production CLI tooling:

| # | Rule | Implementation |
|---|------|---------------|
| 1 | **Structured output is non-negotiable** | `--json` flag on every command. JSON to stdout, messages to stderr. No ANSI in structured output. |
| 2 | **Semantic exit codes are control flow** | 0=success, 1=error, 2=validation, 3=daemon not running, 4=connection failed, 5=service error. Document all codes. |
| 3 | **Zero interactivity by default** | No prompts in non-TTY mode. Provide `--yes`, `--no-prompt` flags. Detect TTY via `process.stdout.isTTY`. |
| 4 | **Idempotent operations** | Agents retry. `start` when running = return status. `enable` when enabled = no-op. Create-if-not-exists. |
| 5 | **Comprehensive help with examples** | `--help` is the agent's primary documentation. Include realistic examples, not just flag descriptions. |
| 6 | **Dry-run for destructive operations** | `--dry-run` shows what would change. Returns same output format as the real operation. |
| 7 | **Batch operations** | Support operating on multiple resources in a single call. Reduces tool calls (each costs tokens/latency). |
| 8 | **Consistent noun-verb hierarchy** | `mycli resource list`, `mycli resource create`, `mycli resource show <id>`. Same verbs across all resource types. |

### Why CLI-Only (No MCP)

The evidence against MCP as a primary transport for AI agent tooling is decisive:

| Metric | CLI | MCP | Source |
|--------|-----|-----|--------|
| Tokens per query | 1,365 | 44,026 (**32x**) | ScaleKit benchmark |
| Reliability | **100%** (25/25) | 72% (18/25) | ScaleKit benchmark |
| Cost at 10K ops/mo | **$3.20** | $55.20 | ScaleKit benchmark |
| Context consumed by schemas | **0%** | up to 72% | Perplexity/Apideck |
| LLM training data | Billions of pipe chains | Zero composition examples | Structural |
| Debugging | Run the command yourself | Spelunk JSON transport logs | Eric Holmes |

**Perplexity dropped MCP** (March 2026) after finding schema overhead consumed most of their context window. **Claude Code itself is CLI-primary** — Bash, Read, Write, Edit, Grep are built-in; MCP tools are deferred and loaded on-demand. Anthropic's own docs state: "It is generally more efficient to prefer CLI tools when available."

MCP retains narrow value for SaaS tools without CLIs, enterprise governance, and non-developer users — but these are not the target for this kernel. CLI apps generated from ProjectOS will always have a CLI. Adding MCP as a secondary transport is a future extension point, not a core concern.

**Decision:** This kernel is **CLI-only**. The `--json` flag + structured output + semantic exit codes provide everything an AI agent needs. MCP can be layered on later by reading the same Zod schemas if a use case emerges — but it is not built into the kernel.

### Agent-Facing Design Principles

#### Discoverability

```bash
# Agents can explore the full command tree
mycli --help                    # Top-level groups
mycli daemon --help             # Group commands
mycli daemon start --help       # Full argument documentation

# Capability introspection as JSON
mycli --capabilities --json     # Returns ServerCapabilities
```

#### Predictable JSON Output

Every command supports `--json`. The schema is always:

```json
{
  "ok": true | false,
  "result": { ... } | null,
  "error": { "code": "...", "message": "..." } | null
}
```

Agents never need to parse human-readable output.

#### Actionable Errors

```json
{
  "ok": false,
  "error": {
    "code": "daemon.not_running",
    "message": "Daemon is not running",
    "suggestion": "Start the daemon with: mycli daemon start",
    "context": {
      "pidFile": "~/.mycli/daemon.pid",
      "socketPath": "~/.mycli/daemon.sock"
    }
  }
}
```

Errors include:
- What went wrong (code + message)
- How to fix it (suggestion)
- Relevant state for debugging (context)

#### Idempotency

Commands that mutate state are safe to retry:
- `mycli daemon start` when already running → returns current status
- `mycli service enable scheduler` when already enabled → no-op success
- `mycli config set key value` with same value → no-op success

#### SKILL.md (Agent Discovery File)

Every generated CLI ships with a `SKILL.md` that AI agents can read:

```yaml
---
name: "mycli"
description: "Brief description of what the CLI does"
version: "1.0.0"
triggers:
  - "manage services"
  - "start daemon"
  - "check status"
---

# mycli

## Prerequisites
- Node.js >= 20
- mycli installed globally: npm install -g mycli

## Command Groups
- `daemon` — Manage the background daemon
- `service` — List, enable, disable services
- `config` — Manage configuration

## Quick Start
\```bash
mycli daemon start        # Start the daemon
mycli service list --json # List services as JSON
\```

## Agent Guidance
- Always use `--json` for machine-readable output
- Check `mycli daemon status --json` before sending commands
- Use exit codes to determine success/failure
```

---

## 15. ProjectOS Integration

### Where the CLI Kernel Fits

```
@projectos/contracts  (Zod schemas — SSoT for ALL types)
       │
       ├── core/          (Result, Error, Metadata, Pagination)
       ├── cli/           (NEW: Command schemas, config schemas)
       │
       +──→ @projectos/codegen  (generates JSON Schema + SDK barrel)
       │    ├── cli-surface     (NEW: generates CLI arg parsers from schemas)
       │    └── daemon-handlers (NEW: generates daemon command handlers)
       │
       +──→ @projectos/io       (Result monad, errors, logger, config)
       │
       +──→ @projectos/cli-kernel (NEW: reusable daemon + service runtime)
       │    ├── platform/       (OS-specific layer)
       │    ├── daemon/         (Process lifecycle, PID, signals)
       │    ├── server/         (IPC server, request routing)
       │    ├── service/        (Service registry, dependency resolution)
       │    └── transport/      (TCP, Unix socket, named pipe)
       │
       └──→ @projectos/sdk     (re-exports everything for downstream)
```

### New Packages

| Package | Role | Depends On |
|---------|------|-----------|
| `@projectos/cli-kernel` | Reusable daemon + service runtime | `@projectos/contracts`, `@projectos/io` |

### New Contract Domain: `cli`

```
packages/contracts/src/cli/
├── index.ts
├── command.schema.ts        # Base command envelope schemas
├── config.schema.ts         # Daemon config schema
├── health.schema.ts         # Health check schemas
├── service.schema.ts        # Service lifecycle schemas
├── transport.schema.ts      # IPC message envelope schemas
└── plugin.schema.ts         # Plugin manifest schema
```

### Codegen Extension

The codegen pipeline gains a new stage:

```
Stage 1: Discover .schema.ts files
Stage 2: Generate JSON Schema
Stage 3: Generate SDK barrel
Stage 4: Generate CLI surface (NEW)
         → Reads cli/*.schema.ts
         → Produces CLI arg parsers (commander/citty)
         → Produces daemon handler stubs
         → Produces SKILL.md from schema descriptions
```

### Build Order

```
contracts → codegen → io → cli-kernel → sdk → everything else
```

---

## 16. Generation Pipeline

### From Natural Language to Running CLI

This is the deterministic pipeline an AI agent follows to generate a CLI application:

```
┌─────────────────────────────────────────────────────────┐
│  Phase 1: Requirements Analysis                          │
│  "I want a CLI that manages background jobs"             │
│  → Identify domains, commands, services                  │
│  → Output: Command tree + service list                   │
├─────────────────────────────────────────────────────────┤
│  Phase 2: Contract Definition                            │
│  → Write Zod schemas for every command (input + output)  │
│  → Write config schema                                   │
│  → Write service schemas                                 │
│  → Output: packages/contracts/src/cli/{domain}/*.schema  │
├─────────────────────────────────────────────────────────┤
│  Phase 3: Codegen                                        │
│  → Run pnpm codegen                                      │
│  → Produces: JSON Schema, SDK barrel, CLI surface stubs  │
│  → Output: generated/ + SDK + CLI stubs                  │
├─────────────────────────────────────────────────────────┤
│  Phase 4: Service Implementation                         │
│  → Implement each service against its interface           │
│  → Wire services into the daemon via ServiceRegistry     │
│  → Business logic goes here                              │
│  → Output: Service implementations                       │
├─────────────────────────────────────────────────────────┤
│  Phase 5: Integration & Testing                          │
│  → Wire CLI surface to daemon handlers                   │
│  → Test each command E2E (CLI → daemon → service)        │
│  → Verify --json output matches schemas                  │
│  → Output: Passing test suite                            │
├─────────────────────────────────────────────────────────┤
│  Phase 6: Documentation & Publishing                     │
│  → Generate SKILL.md from schemas                        │
│  → Generate --help from .describe() strings              │
│  → Package as installable binary                         │
│  → Output: Installable CLI + SKILL.md                    │
└─────────────────────────────────────────────────────────┘
```

### Phase 2 is the Critical Step

The quality of the generated CLI is entirely determined by the quality of the schemas. An AI agent that writes good schemas (clear names, useful `.describe()` strings, correct types, sensible defaults) will produce a good CLI. Everything else is mechanical derivation.

---

## 17. Reference Implementations

### Prior Art & Patterns Studied

| Project | What We Learned |
|---------|----------------|
| **Docker** (`docker` + `dockerd`) | The canonical CLI+daemon pattern. Unix socket IPC. PID file management. |
| **CLI-Anything** (HKUDS) | 7-phase generation pipeline. HARNESS.md as codegen spec. SKILL.md for agent discoverability. `--json` flag convention. Click-based command groups. REPL + subcommand dual mode. 33+ generated CLIs proving the pattern works. |
| **Kubernetes** (`kubectl` + `kube-apiserver`) | Declarative config, resource-based command structure, context switching. |
| **Tailscale** (`tailscale` + `tailscaled`) | Self-managing daemon. Cross-platform binary. TCP fallback from Unix socket. |
| **systemd** (`systemctl` + `systemd`) | Service dependency graph. Unit files as declarative service definitions. |
| **Commander.js** | Fluent API for command definition. Subcommand patterns. TypeScript-first. |
| **oclif** (Salesforce) | Plugin architecture. Command discovery from filesystem. Hooks system. |
| **citty** (UnJS) | Lightweight, lazy subcommand loading. Good for minimal CLIs. |

### CLI-Anything Key Patterns Adopted

From studying the HARNESS.md methodology:

1. **Phased generation** — Analysis before implementation
2. **Backend wrapping, not reimplementation** — The CLI is an interface TO software, not a replacement
3. **SKILL.md convention** — Self-describing CLI for AI discoverability
4. **JSON output mode on every command** — Non-negotiable for agent consumption
5. **Test plan before test code** — TEST.md written before implementation
6. **Fail loudly** — Agents need unambiguous errors to self-correct
7. **Introspection commands** — `info`, `list`, `status` before mutation
8. **REPL + CLI dual mode** — Interactive for humans, subcommands for agents/scripts

### What This Kernel Adds Beyond CLI-Anything

| CLI-Anything | This Kernel |
|-------------|-------------|
| Python + Click | TypeScript + contract-first |
| Per-app generation | Reusable kernel runtime |
| HARNESS.md spec | Zod schemas as SSoT |
| No daemon pattern | Full daemon + service architecture |
| File-based state | Daemon-managed state + services |
| Single-process | Multi-service daemon |

---

## 18. CLI Framework Recommendation

### Evaluation Matrix

| Feature | Commander | oclif | Yargs | **Citty** |
|---------|-----------|-------|-------|-----------|
| Command model | Imperative chaining | Class-per-file (FS routing) | Module export objects | **Declarative objects** |
| Subcommand nesting | `.command()` / `.addCommand()` | Directory hierarchy | `.commandDir()` recursive | **`subCommands` object** |
| Plugin system | None (composition) | First-class npm plugins + hooks | None (`.commandDir` + visit) | **`defineCittyPlugin` (setup/cleanup)** |
| Lifecycle hooks | preAction, postAction | init, prerun, postrun, custom | Middleware, .check() | **setup, run, cleanup (guaranteed)** |
| Lazy loading | Stand-alone executables | JIT plugin loading | `.commandDir()` at runtime | **Dynamic `import()` in subCommands** |
| TypeScript | Good (ships types) | Excellent (TypeScript-first classes) | Fair (@types/yargs) | **Excellent (full inference)** |
| Programmatic generation | Excellent (factory functions) | Moderate (class-based) | Good (object definitions) | **Excellent (declarative objects)** |
| Ecosystem weight | ~50KB, zero deps | Heavy (many @oclif/* pkgs) | ~80KB, few deps | **~5KB, zero deps** |

### Recommendation: **Citty** (Primary) + Commander.js (Fallback)

**Citty** (`unjs/citty`) is the best fit for ProjectOS because:

1. **Declarative command definitions** — `defineCommand({ meta, args, subCommands, run })` maps directly to Zod schema-driven generation. You can build the command object programmatically from schema metadata.

2. **Full TypeScript inference** — `args.name` in `run()` is correctly typed based on the `args` definition, with zero manual type annotations.

3. **Guaranteed cleanup hooks** — `setup()` and `cleanup()` run even if `run()` throws, making it ideal for daemon lifecycle management (connect in setup, disconnect in cleanup).

4. **Lazy subcommand loading** — `sub: () => import("./sub.mjs").then(m => m.default)` means commands load only when invoked. Critical for large CLIs.

5. **Plugin system** — `defineCittyPlugin({ name, setup, cleanup })` creates reusable lifecycle plugins that receive parsed args.

6. **Zero dependencies, ~5KB** — Minimal surface area, no supply chain risk, fast startup.

7. **UnJS ecosystem** — Pairs naturally with `unbuild` for packaging and the broader UnJS toolkit.

8. **Programmatic invocation** — `runCommand(cmd, opts)` enables testing and agent consumption without spawning a subprocess.

### Zod-to-Citty Derivation Pattern

```typescript
// Schema defines the CLI argument
const PortArg = z.number().int().min(1).max(65535).default(9123)
  .describe('TCP port for the daemon');

// Derived Citty arg definition
const portCittyArg = {
  type: 'string',  // CLI args arrive as strings
  default: '9123',
  description: 'TCP port for the daemon',
  // Validation happens via Zod .parse() after Citty parsing
};
```

The codegen pipeline (Stage 4) reads Zod schemas and emits Citty `defineCommand()` objects automatically.

---

## 19. Backend Communication Patterns

Learned from CLI-Anything's 33+ generated CLIs across diverse software types:

### Pattern A: Subprocess / Headless Invocation (Most Common)

The CLI generates valid intermediate files, then invokes the real software in headless mode.

```
CLI → builds project file (ODF, MLT XML, SVG, .blend script)
    → subprocess.run(["software", "--headless", ...])
    → verifies output (magic bytes, file size, format)
```

| Software | Invocation |
|----------|-----------|
| LibreOffice | `libreoffice --headless --convert-to pdf` |
| Blender | `blender --background --python script.py` |
| GIMP | `gimp -i -b '(script-fu ...)'` |
| Inkscape | `inkscape --actions="..." --export-filename=...` |
| FFmpeg/melt | `melt project.mlt -consumer avformat:output.mp4` |

**When to use:** Target software has a CLI/scripting interface and can run headless.

### Pattern B: REST API Client

The CLI wraps HTTP endpoints of a running service.

```
CLI → HTTP request to localhost:PORT/api/endpoint
    → JSON response
    → formatted output
```

**When to use:** Target is a web service, cloud API, or locally-hosted API server (Ollama, ComfyUI, WireMock, AdGuard Home).

### Pattern C: MCP-to-CLI Bridge

For software that *only* exposes an MCP server (no native CLI), the generated CLI wraps the MCP server as a backend — giving it a proper CLI interface.

```
CLI → spawns MCP server process (stdio_client)
    → session.call_tool(tool_name, arguments)
    → structured response → formatted as CLI output
```

**When to use:** Target software has an MCP server but no CLI. The CLI *wraps* MCP to provide a better agent interface — this is not adding MCP to our kernel, it's making MCP-only tools accessible via CLI.

### Pattern D: WebSocket Protocol

Real-time bidirectional communication for event-driven software.

```
CLI → WebSocket connect to ws://localhost:PORT
    → send JSON-RPC commands
    → receive events/responses
```

**When to use:** Target software uses WebSocket for control (OBS Studio's obs-websocket, etc.).

### Pattern E: Injected Bridge (Game/App Mod)

A bridge mod injects an HTTP server into a running application process.

```
Game Process → Bridge Mod injects HTTP server at localhost:PORT
CLI → HTTP requests to bridge
    → Bridge translates to game API calls
```

**When to use:** Target is a running application with a modding API but no external CLI.

### Pattern Selection Rule

```
Does it have a CLI?        → Pattern A (subprocess)
Does it have a REST API?   → Pattern B (HTTP client)
Does it have an MCP server?→ Pattern C (wrap MCP behind CLI)
Does it use WebSocket?     → Pattern D (WebSocket)
Can it be modded?          → Pattern E (injected bridge)
None of the above?         → Build a bridge (E) or build a REST wrapper
```

---

## Appendix A: Minimal Example

A complete minimal CLI app using this kernel:

```
my-task-runner/
├── packages/contracts/src/cli/tasks/
│   ├── index.ts
│   └── task.schema.ts       # TaskCreate, TaskList, TaskRun schemas
├── packages/cli-kernel/     # @projectos/cli-kernel (shared)
├── src/
│   ├── services/
│   │   └── task.service.ts  # Implements Service interface
│   ├── daemon.ts            # Wires services + starts daemon
│   └── cli.ts               # CLI surface (generated from schemas)
├── mycli.config.json
└── package.json
```

The service:
```typescript
const taskService: Service = {
  name: 'tasks',
  description: 'Background task runner',
  dependencies: [],
  async init(ctx) { /* load persisted tasks */ },
  async start() { /* begin processing queue */ },
  async stop() { /* drain queue */ },
  async destroy() { /* persist state */ },
  async health() { return { status: 'running', pending: queue.length }; },
  commands() { return [createTask, listTasks, runTask]; },
};
```

---

## Appendix B: Glossary

| Term | Definition |
|------|-----------|
| **SSoT** | Single Source of Truth — one authoritative definition from which all others derive |
| **IPC** | Inter-Process Communication — how the CLI talks to the daemon |
| **PID file** | A file containing the daemon's process ID, used for single-instance enforcement |
| **Grace period** | Time allowed for in-flight requests to complete during shutdown |
| **Service graph** | Directed acyclic graph of service dependencies determining start/stop order |
| **REPL** | Read-Eval-Print Loop — interactive command mode |
| **Kernel** | The reusable template pattern, not an OS kernel |

---

## Appendix C: Decision Log

| Decision | Rationale |
|----------|-----------|
| TCP as default transport | Cross-platform, debuggable, standard tooling works |
| JSON config format | Aligns with ProjectOS, schema-validatable, no extra parser |
| Zod schemas as SSoT | Already the pattern in ProjectOS. Types, validation, docs in one place |
| TypeScript | ProjectOS is TypeScript. Single language for CLI + daemon + services |
| PID file for locking | Simple, universal, well-understood pattern |
| `--json` flag convention | Adopted from CLI-Anything's proven pattern for agent consumption |
| Result envelope on all responses | Matches ProjectOS `Result<T, E>` pattern |
| SKILL.md convention | Adopted from CLI-Anything for AI agent discoverability |
| CLI-only, no MCP | MCP costs 4-32x more tokens, 72% reliability vs 100%, $55 vs $3/mo at scale. Perplexity dropped it. Claude Code is CLI-primary. LLMs have zero MCP training data vs billions of CLI examples. MCP can be layered later via codegen if needed. |
| Citty over Commander/oclif | Declarative objects ideal for codegen, full TS inference, guaranteed cleanup hooks, lazy loading, 5KB zero-dep, setup/cleanup fits daemon lifecycle |
