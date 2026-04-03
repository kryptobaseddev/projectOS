# Modern CLI Tool Architecture Patterns -- Research Report

**Date**: 2026-04-03
**Scope**: CLI + Daemon patterns, IPC, frameworks, process management, plugins, configuration, cross-platform, AI-optimized design, TypeScript/Node.js specifics
**Relevance**: Informing ProjectOS CLI/daemon architecture decisions

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [CLI + Daemon Communication Patterns](#2-cli--daemon-communication-patterns)
3. [IPC Patterns](#3-ipc-patterns)
4. [Modern CLI Frameworks](#4-modern-cli-frameworks)
5. [Process Management](#5-process-management)
6. [Plugin and Extension Systems](#6-plugin-and-extension-systems)
7. [Configuration Management](#7-configuration-management)
8. [Cross-Platform Considerations](#8-cross-platform-considerations)
9. [AI/LLM-Optimized CLI Design](#9-aillm-optimized-cli-design)
10. [TypeScript/Node.js Daemon Patterns](#10-typescriptnodejs-daemon-patterns)
11. [Contract-First CLI Development](#11-contract-first-cli-development)
12. [Architectural Recommendations for ProjectOS](#12-architectural-recommendations-for-projectos)
13. [Sources](#13-sources)

---

## 1. Executive Summary

Modern CLI architecture has evolved significantly, driven by two forces: the maturity of cloud-native tooling (Docker, Kubernetes, Terraform) and the emergence of AI agents as primary CLI consumers. The research reveals several convergent patterns:

- **Client-server separation** is the dominant architecture for any CLI managing stateful resources. The CLI is a thin client; the daemon holds state and logic.
- **Structured output is non-negotiable**. JSON output with `--output json` or `--json` flags is now treated as a stable API contract, not an optional convenience.
- **Contract-first development** (spec-driven, schema-derived) is emerging as the standard for AI-era tooling. Zod schemas generating CLI interfaces aligns directly with ProjectOS's existing contract-first architecture.
- **Unix domain sockets** outperform TCP loopback by ~50% for local IPC in Node.js (130us vs 334us average latency), but TCP is the cross-platform safe choice.
- **oclif** is the production-proven TypeScript CLI framework for plugin-based architectures (Salesforce CLI, Heroku CLI, Shopify CLI, Twilio CLI).
- **AI agents are a new user persona** requiring deterministic behavior, semantic exit codes, non-interactive modes, and machine-readable output as first-class design concerns.
- **The CLI + MCP dual interface** is emerging as the canonical pattern: CLI for state-changing write operations, MCP for read-only system exploration.

---

## 2. CLI + Daemon Communication Patterns

### 2.1 The Docker Model (Reference Architecture)

Docker established the canonical CLI-daemon pattern that most modern tools follow:

```
User -> docker CLI -> REST API over Unix socket -> dockerd (daemon)
                                                      |
                                                  containerd -> runc -> containers
```

**Key characteristics:**
- **Strict client-server separation**: `docker` (CLI) and `dockerd` (daemon) are separate binaries
- **Communication**: REST API over Unix socket (`/var/run/docker.sock`) or TCP (port 2375/2376)
- **CLI as translator**: The CLI translates user commands into REST API calls, receives responses, and formats them for display
- **Remote capability**: Client and daemon can run on different machines (Docker over SSH, Docker over TCP)
- **Stateless CLI**: The CLI holds no state; all state lives in the daemon

**Lesson**: The CLI should never know the implementation details. It only knows the API contract.

### 2.2 The Kubernetes Model (API-Centric)

kubectl takes the Docker pattern further with a fully declarative, API-driven architecture:

```
User -> kubectl -> HTTP REST -> kube-apiserver -> etcd (state)
                                    |
                                controllers -> kubelet -> containers
```

**Key characteristics:**
- Every `kubectl` command becomes an HTTP request to the API server
- Authentication, authorization, and admission control happen at the API layer
- Output formats are treated as stable contracts (`-o json`, `-o yaml`, `-o jsonpath`)
- The API server is the single point of truth; all other components are reconciliation loops

**Lesson**: Treat CLI output formats as versioned API surfaces. Breaking changes to structured output break all automation.

### 2.3 The Tailscale Model (Split Binary)

Tailscale separates the privileged daemon from the unprivileged CLI:

```
tailscale (CLI) -> local API -> tailscaled (daemon, privileged)
                                    |
                                network handling, WireGuard tunnels
```

**Key characteristics:**
- `tailscale` is the CLI binary; `tailscaled` is the daemon (note the `d` suffix convention)
- The daemon handles privileged network operations
- The CLI communicates with the daemon via a local API
- Platform-specific daemon management: systemd on Linux, flags in `/etc/default/tailscaled`; launchd on macOS; Windows service
- Environment variables for configuration override

**Lesson**: Separate privilege levels. The CLI runs as the user; the daemon runs with elevated permissions when needed.

### 2.4 The PM2 Model (Process Manager via Unix Sockets)

PM2 demonstrates the Node.js-native daemon pattern:

```
pm2 CLI -> RPC socket -> PM2 God Daemon -> managed processes
           PUB socket <- event streaming
```

**Key characteristics:**
- Two Unix socket types: RPC (command/response) and PUB (event streaming)
- CLI commands flow through the RPC socket without affecting running processes
- Log events stream through the PUB socket
- No TCP port conflicts since everything uses file-based sockets
- PID files at `~/.pm2/pids/` for process tracking

**Lesson**: Separate control plane (RPC) from data plane (events/logs) at the IPC level.

### 2.5 Emerging Pattern: CLI + MCP Dual Interface

The most significant emerging pattern (2025-2026) separates interfaces by operation type:

```
Write operations (state changes):
  Agent -> generates config (YAML/JSON) -> human review -> CLI apply -> infrastructure

Read operations (exploration):
  Agent -> MCP query -> structured response -> agent reasoning -> next action
```

**Rationale** (from RudderStack, InfoQ, and others):
- **Write path** (CLI): Changes remain explicit, reviewable, version-controlled. Humans stay in the loop. Deterministic.
- **Read path** (MCP): Safe exploration without mutation risk. Agents can iterate, query, and reason freely.
- Agents excel at generating structured configuration (the write path)
- Agents are inherently exploratory (the read path) and need safe, read-only interfaces

**Lesson**: Design for both personas from day one. CLI for mutation, MCP for observation.

---

## 3. IPC Patterns

### 3.1 Unix Domain Sockets

**Performance**: ~50% lower latency than TCP loopback for Node.js IPC (130us avg vs 334us avg in benchmarks).

**How they work**: Treated as special files (typically `.sock` extension) using the kernel's IPC mechanisms directly. No protocol overhead (no headers, checksums, sequence numbers), single copy operation in kernel space, reduced context switches.

**Node.js implementation**:
```typescript
import * as net from 'node:net';

const SOCKET_PATH = '/tmp/myapp.sock';

// Server
const server = net.createServer((stream) => {
  stream.on('data', (msg) => { /* handle */ });
});
server.listen(SOCKET_PATH);

// Client
const client = net.createConnection(SOCKET_PATH);
client.write(JSON.stringify({ command: 'status' }));
```

**When to use**: Local-only IPC, same-machine daemon communication, performance-critical paths.
**Limitation**: Not available on Windows (use Named Pipes instead).

### 3.2 TCP Loopback (127.0.0.1)

**Advantage**: Works identically on Linux, macOS, and Windows. The cross-platform safe choice.

**Trade-off**: Higher latency than Unix sockets, requires port management, potential port conflicts.

**Pattern**: Bind to `127.0.0.1` (not `0.0.0.0`) for local daemons. Never expose to the network without explicit opt-in.

### 3.3 gRPC

**When to use**: Complex service interfaces, streaming, strong typing, multi-language clients.

**Node.js libraries**: `@grpc/grpc-js` with `@grpc/proto-loader` or generated TypeScript from `.proto` files.

**Key patterns**:
- Four communication patterns: unary, server streaming, client streaming, bidirectional
- Can run over Unix domain sockets for local IPC with gRPC's performance benefits
- Interceptors for logging, authentication, rate limiting
- Built-in health checking protocol

**Trade-off**: Heavier dependency, more complex setup. Best for larger systems where the schema guarantees pay off.

### 3.4 REST over HTTP

**When to use**: Simple request/response, human-debuggable (curl-friendly), wide ecosystem support.

**Pattern**: The Docker model -- REST API over Unix socket or TCP. Fastify or Express as the HTTP layer in Node.js.

### 3.5 stdio/IPC Pipes

**When to use**: CLI spawns daemon as child process, communication through pipes. This is how MCP servers communicate with Claude Code.

**Pattern**: Parent process spawns child, communicates via stdin/stdout or Node.js IPC channel.

**Limitation**: Requires parent process to remain alive, or explicit detachment.

### 3.6 Decision Matrix

| Pattern | Latency | Cross-Platform | Complexity | Best For |
|---------|---------|----------------|------------|----------|
| Unix Socket | Lowest (~130us) | Linux/macOS only | Low | Local daemon IPC |
| TCP Loopback | Medium (~334us) | All platforms | Low | Cross-platform daemons |
| gRPC | Low-Medium | All platforms | High | Complex APIs, streaming |
| REST/HTTP | Medium | All platforms | Medium | Simple APIs, debugging |
| stdio/pipes | Very Low | All platforms | Low | Spawned subprocesses |

---

## 4. Modern CLI Frameworks

### 4.1 Commander.js (Recommended for Most TypeScript CLIs)

- **Downloads**: ~35M weekly
- **Pattern**: Declarative, fluent API with method chaining
- **TypeScript**: Infers option types from definitions
- **Subcommands**: Nested `Command` instances
- **Strengths**: Minimal API, composable, lightweight, excellent TypeScript support
- **Best for**: Simple to medium CLIs, rapid development

### 4.2 yargs

- **Downloads**: ~30M weekly
- **Pattern**: Builder pattern, spec object for each command
- **TypeScript**: Strong typing through builder pattern
- **Strengths**: Rich middleware system, powerful argument parsing, yargs-parser
- **Middleware**: Supports middleware chain for pre-processing
- **Best for**: CLIs with complex argument parsing needs

### 4.3 oclif (Recommended for Plugin-Based Enterprise CLIs)

- **Downloads**: ~200K weekly
- **Pattern**: Class-based commands, directory-based routing
- **TypeScript**: Written in TypeScript, TypeScript-first design
- **Strengths**:
  - Production-proven plugin system (Salesforce CLI, Heroku CLI, Shopify CLI, Twilio CLI)
  - Auto-generated help, command manifest for performance
  - Flexible taxonomy (colon-separated or space-separated commands)
  - Built-in testing framework (`@oclif/test`)
  - Auto-updating installers (no Node.js required on target)
  - Shell autocomplete generation
- **Plugin architecture**:
  - Plugins install via `myapp plugins install @company/plugin-name`
  - Own npm package lifecycle, appear as native commands
  - Loaded in order: `devPlugins` then `plugins`
  - `oclif.manifest.json` caches command metadata for performance
- **Project structure**:
  ```
  src/
    commands/
      list.ts          # myapp list
      config/
        show.ts        # myapp config show
        set.ts         # myapp config set
    hooks/
      init.ts          # Runs before every command
  ```
- **Weaknesses**: Overkill for small CLIs, verbose class-based syntax, opinionated
- **Best for**: Platform CLIs, multi-team development, plugin ecosystems

### 4.4 Cobra (Go) -- Reference Architecture

- **Used by**: kubectl, Hugo, GitHub CLI, Docker CLI
- **Pattern**: Explicit command registration, persistent/local flags
- **Plugin support**: Command tree naturally supports plugins as separate binaries
- **Configuration**: Deep integration with Viper for config management
- **Relevance to TypeScript**: The command hierarchy and flag patterns established by Cobra inform good CLI design in any language

### 4.5 Framework Selection Guide

| Criterion | Commander.js | yargs | oclif |
|-----------|-------------|-------|-------|
| Simple CLI (5 commands) | Best | Good | Overkill |
| Medium CLI (20 commands) | Good | Good | Good |
| Enterprise CLI (50+ commands) | Possible | Possible | Best |
| Plugin system needed | No | No | Yes |
| Multi-team development | No | No | Yes |
| Startup time | Fastest | Fast | Slower (mitigated by manifest) |
| Learning curve | Low | Medium | High |

---

## 5. Process Management

### 5.1 PID File Pattern

The standard mechanism for tracking daemon processes:

```typescript
const PID_FILE = path.join(os.homedir(), '.myapp', 'daemon.pid');

function writePid(pid: number): void {
  fs.mkdirSync(path.dirname(PID_FILE), { recursive: true });
  fs.writeFileSync(PID_FILE, String(pid), 'utf-8');
}

function readPid(): number | null {
  try {
    const pid = parseInt(fs.readFileSync(PID_FILE, 'utf-8').trim(), 10);
    process.kill(pid, 0); // signal 0 = check if alive, does NOT kill
    return pid;
  } catch {
    return null; // PID file stale or process dead
  }
}

function removePid(): void {
  try { fs.unlinkSync(PID_FILE); } catch { /* already gone */ }
}
```

**Critical detail**: `process.kill(pid, 0)` checks if a process exists without sending a signal. This is essential for detecting stale PID files from hard crashes, `kill -9`, OOM killer events, or power loss.

### 5.2 Signal Handling and Graceful Shutdown

The state transition model: `Accepting Traffic -> Draining -> Closed`

**Essential signals**:
- `SIGTERM`: Standard termination request (from process managers, orchestrators, `kill`)
- `SIGINT`: Interactive interrupt (Ctrl+C)
- `SIGKILL`: Cannot be caught -- OS forcefully kills the process

**Pattern**:
```typescript
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Received ${signal}. Starting graceful shutdown...`);

  // 1. Stop accepting new work
  health.setTerminating();

  // 2. Stop producers (timers, watchers, event sources)
  clearInterval(healthTimer);
  connector?.disconnect();

  // 3. Drain in-flight work
  server.close();

  // 4. Flush consumers (storage, logs)
  await store.close();

  // 5. Clean up resources
  removePid();

  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
```

**Shutdown ordering matters**: Stop producers before flushing consumers. A health checker still running during a storage flush can cause data corruption. This is a common real-world bug.

**Forced shutdown timeout**:
```typescript
setTimeout(() => {
  console.error('Forced shutdown after timeout');
  process.exit(1);
}, 10_000); // 10 second grace period
```

### 5.3 Health Check Pattern

Health checks serve dual purposes: monitoring and boot verification.

```typescript
app.get('/health', async () => ({
  status: 'ok',
  pid: process.pid,
  uptime: process.uptime(),
  memory: Math.round(process.memoryUsage().rss / 1024 / 1024),
}));
```

**Boot verification**: After forking a daemon, the parent process should verify the daemon actually started:

```typescript
async function verifyDaemonStarted(port: number): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 1000)); // Wait for module loading
  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false; // Daemon failed to start
  }
}
```

Without this, the CLI prints "Daemon started" while the daemon is actually dead from a port conflict.

### 5.4 Kubernetes-Style Health Probes

For production deployments:

| Probe | Purpose | On Failure |
|-------|---------|------------|
| `livenessProbe` (/health/live) | Is the process running? | Restart the pod |
| `readinessProbe` (/health/ready) | Can it handle traffic? | Remove from service |
| `startupProbe` | Still starting up? | Delay other probes |

---

## 6. Plugin and Extension Systems

### 6.1 The oclif Plugin Model (Gold Standard for TypeScript)

The most battle-tested plugin architecture in the TypeScript CLI ecosystem:

**How plugins work**:
- Plugins are npm packages that export commands, hooks, or other plugins
- Installed via `myapp plugins install @org/plugin-name`
- Appear as first-class commands indistinguishable from built-in ones
- Each plugin has its own npm package lifecycle

**Plugin types**:
1. **Bundled plugins**: Shipped with the CLI, declared in `package.json`
2. **User-installed plugins**: Installed by users at runtime
3. **Dev plugins**: Available only during development

**Salesforce CLI architecture** (production example):
- Core CLI is thin; business logic lives in npm libraries
- Plugins are light wrappers around shared libraries
- Multiple consumers (CLI, VS Code extension) share the same libraries
- Plugins can be previewed before official release

**Hook system**:
- `init`: Runs before every command
- `prerun`: Runs before a specific command
- `postrun`: Runs after a specific command
- Custom hooks can be defined

### 6.2 The Cobra Plugin Model (Binary Discovery)

Cobra's approach: plugins are separate binaries discovered via PATH:

```
myapp-plugin-foo   # Binary in PATH
myapp plugin foo   # Invoked as subcommand
```

**Advantage**: Language-agnostic plugins. Any binary that follows the naming convention works.
**Disadvantage**: No structured metadata, no type safety across the boundary.

### 6.3 The Git Plugin Model (Subcommand Discovery)

Git uses the same PATH-based discovery:

```
git-credential-store  -> git credential-store
git-lfs               -> git lfs
```

### 6.4 Hybrid: MCP as a Plugin Protocol

An emerging pattern treats MCP servers as CLI plugins:

```typescript
// Cobra CLI extended into an MCP server
// yutu mcp -- starts MCP server mode
// yutu agent -- starts agent mode
// Same domain logic shared across all interfaces
```

The key insight from the Cobra + MCP integration: all three interfaces (CLI, MCP, Agent) share the same domain logic. Only the input layer differs. ~80% of an MCP schema can be auto-generated from existing flag metadata.

---

## 7. Configuration Management

### 7.1 Precedence Rules (Industry Standard)

The universal order, from lowest to highest priority:

```
1. Built-in defaults (in code)
2. Global config file (~/.config/myapp/config.yaml)
3. Project config file (./myapp.config.yaml)
4. Environment variables (MYAPP_*)
5. CLI flags (--flag value)
```

This is the convention followed by AWS CLI, Docker, kubectl, Terraform, and virtually every major CLI tool.

**Critical rule**: CLI flags always win. If a flag is specified, it overrides everything else.

**Environment variable naming**: Use a consistent prefix derived from the tool name: `MYAPP_PORT`, `MYAPP_LOG_LEVEL`, `MYAPP_CONFIG_PATH`.

### 7.2 Zod-Based Configuration Validation

For TypeScript projects, Zod provides the ideal config validation pattern:

```typescript
import { z } from 'zod';

const ConfigSchema = z.object({
  port: z.number().default(17890),
  host: z.string().default('127.0.0.1'),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  dataDir: z.string().default(path.join(os.homedir(), '.myapp')),
});

type Config = z.infer<typeof ConfigSchema>;

function loadConfig(): Config {
  const raw = {
    ...loadConfigFile(),           // Layer 2-3
    ...loadEnvironmentVariables(), // Layer 4
    ...loadCliFlags(),             // Layer 5
  };
  return ConfigSchema.parse(raw);  // Validates and provides defaults
}
```

**Benefits**:
- Runtime validation with clear error messages
- Static type inference (`z.infer<>`)
- Default values built into the schema
- Single source of truth for config shape

### 7.3 Config File Formats

| Format | Human Readable | Comments | Nesting | Ecosystem |
|--------|---------------|----------|---------|-----------|
| JSON | Medium | No | Yes | Universal |
| YAML | High | Yes | Yes | DevOps standard |
| TOML | High | Yes | Limited | Rust/Go ecosystem |
| .env | High | Yes | No | Node.js standard |

**Recommendation**: Support multiple formats with a priority order (like ESLint: `.js` > `.mjs` > `.cjs` > `.ts`). Use YAML or TOML for the primary config file (human-friendly with comments), JSON for machine-generated config.

---

## 8. Cross-Platform Considerations

### 8.1 Platform Differences

| Concept | Linux | macOS | Windows |
|---------|-------|-------|---------|
| Background process | Daemon | Daemon | Windows Service |
| Supervisor | systemd | launchd | Service Control Manager |
| Config file | .service file | .plist file | Registry entries |
| Install command | systemctl enable | launchctl load | sc.exe create |
| Socket file | /var/run/foo.sock | /var/run/foo.sock | Named Pipe (\\.\pipe\foo) |
| Signal handling | SIGTERM/SIGINT | SIGTERM/SIGINT | TerminateProcess |
| Data directory | XDG ($HOME/.config) | ~/Library/Preferences | %APPDATA% |

### 8.2 Strategies for Cross-Platform Daemon Management

**Strategy 1: Foreground Process + User Manages Lifecycle**
- Simplest approach. Daemon runs as a long-lived foreground process.
- User wraps in systemd, launchd, or Windows Service themselves.
- Most common for development tools. Docker Desktop, language servers, MCP servers.

**Strategy 2: Auto-Install as OS Service**
- CLI detects OS and generates appropriate config:
  - Linux: writes systemd `.service` file, runs `systemctl enable`
  - macOS: writes `~/Library/LaunchAgents/com.myapp.plist`, runs `launchctl load`
  - Windows: registers with Service Control Manager
- Used by Tailscale, Syncthing, Prometheus node_exporter

**Strategy 3: Self-Managing Daemon (Fork Pattern)**
- Binary forks itself into the background
- Writes PID file for lifecycle management
- Works identically on Linux/macOS; Windows needs `windowsHide: true`
- Used by many Node.js CLI tools

**For Node.js specifically**:
```typescript
const child = fork(__filename, ['start', '--_daemon'], {
  detached: true,        // Own process group
  stdio: ['ignore', logFd, logFd, 'ipc'],
  env: { ...process.env },
  ...(process.platform === 'win32' ? { windowsHide: true } : {}),
});
child.disconnect(); // Drop IPC channel
child.unref();      // Let parent exit
```

### 8.3 Cross-Platform IPC Strategy

**Recommended approach**: Use TCP loopback (`127.0.0.1:PORT`) as the primary IPC mechanism. It works identically on all platforms with zero platform-specific code.

**Optional optimization**: On Linux/macOS, prefer Unix domain sockets for ~50% lower latency. Abstract behind an interface:

```typescript
interface Transport {
  listen(callback: (data: Buffer) => void): Promise<void>;
  send(data: Buffer): Promise<void>;
  close(): Promise<void>;
}

// Factory
function createTransport(config: Config): Transport {
  if (process.platform !== 'win32' && config.preferUnixSocket) {
    return new UnixSocketTransport(config.socketPath);
  }
  return new TcpTransport(config.host, config.port);
}
```

---

## 9. AI/LLM-Optimized CLI Design

This is the most rapidly evolving dimension. AI agents are now a primary CLI consumer alongside humans and CI/CD systems.

### 9.1 The Eight Rules for AI-Agent-Friendly CLIs

Based on synthesis from InfoQ, HackerNoon, Linkly AI, Shovels CLI, and others:

**Rule 1: Structured Output Is Non-Negotiable**
```bash
# Bad: agent must parse unpredictable table layout
$ myctl list pods
NAME     STATUS   AGE
web-1    Running  3d

# Good: agent gets clean, parseable data
$ myctl list pods --json
[{"name": "web-1", "status": "Running", "age_seconds": 259200}]
```
- JSON to stdout, messages/errors to stderr
- Consistent field names and types across commands
- Flat structures preferred over deeply nested ones
- Never include ANSI colors in structured output

**Rule 2: Semantic Exit Codes Are Control Flow**
- `0` = success
- `1` = general error
- `2` = auth/permission error
- `3` = rate limited
- `4+` = application-specific errors
- Document all exit codes; agents branch on them

**Rule 3: Zero Interactivity by Default**
- No prompts, confirmations, progress bars, or pagers in non-TTY mode
- Provide `--no-prompt`, `--yes`, `--force` flags
- Detect TTY: `process.stdout.isTTY`
- Environment variable override: `MYAPP_NO_INTERACTIVE=1`

**Rule 4: Idempotent Operations**
- Agents retry. Commands must handle repeated execution gracefully.
- Create-if-not-exists, update-if-changed semantics
- State changes must be observable through follow-up commands

**Rule 5: Comprehensive Help Text with Examples**
```bash
$ myapp deploy --help
Deploy to an environment.

Usage: myapp deploy <environment> [options]

Arguments:
  environment    Target environment (staging | production)

Options:
  -t, --tag      Docker image tag (default: "latest")
  --dry-run      Simulate without executing

Examples:
  $ myapp deploy staging
  $ myapp deploy production --tag v1.2.0
  $ myapp deploy staging --dry-run --json
```
- Agents read `--help` text as their primary documentation
- Include complete examples, not just flag descriptions
- Be specific and jargon-free

**Rule 6: Dry-Run for Destructive Operations**
- `--dry-run` shows what would change without executing
- Returns the same structured output format as the real operation
- Essential for agent safety and human review

**Rule 7: Batch Operations**
- Support operating on multiple resources in a single call
- Reduces the number of tool calls (each costs tokens/latency)

**Rule 8: Consistent Noun-Verb Hierarchy**
```bash
myapp resource list
myapp resource create
myapp resource delete <id>
myapp resource show <id>
```
- Predictable command structure that agents can infer
- Same verbs across all resource types

### 9.2 Output as API Contract

CLI output must be treated as a versioned API:

**From the Terraform model**: State files include explicit version information, enabling safe schema evolution.

**From the kubectl cautionary tale**: Removing the `--export` flag broke Helm charts, CI/CD pipelines, and thousands of automated workflows. The deprecation was well-documented; the failure was not recognizing that CLI outputs are contracts with dependencies.

**Best practices**:
- Define output schemas using JSON Schema or Zod
- Validate output schemas in CI to detect breaking changes
- Additive changes (new optional fields) are always safe
- Breaking changes require major version bumps with migration paths
- Semantic versioning for CLI releases

### 9.3 CLI + MCP Integration Pattern

The emerging dual-interface pattern:

```
CLI (Write Path):
  - State-changing operations
  - Config generation, review, apply
  - Deterministic, version-controlled
  - Human-in-the-loop

MCP (Read Path):
  - System exploration and diagnosis
  - Read-only queries
  - Safe for agent iteration
  - No mutation risk
```

MCP tool descriptions can be derived directly from existing CLI command definitions. The schema overlap is significant -- a CLI command's flags map almost 1:1 to an MCP tool's `inputSchema`.

### 9.4 Telemetry for Agent Usage

Agent usage patterns differ fundamentally from human patterns:
- Agents adopt all features at once (no gradual discovery)
- They execute consistent flag combinations in rapid succession
- They chain commands in parallel rather than sequentially
- They retry and course-correct based on structured output

Track separately: agent vs. human usage, error rates, command chains, interrupt/timeout patterns. Always with user consent and easy opt-out (`MYAPP_NO_TELEMETRY=1`).

---

## 10. TypeScript/Node.js Daemon Patterns

### 10.1 The Fork-Detach Pattern

The complete pattern for a self-managing Node.js daemon:

```typescript
import { fork } from 'node:child_process';

const DATA_DIR = path.join(os.homedir(), '.myapp');
const LOG_PATH = path.join(DATA_DIR, 'daemon.log');
const PID_FILE = path.join(DATA_DIR, 'daemon.pid');

function startDaemon(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  rotateLog(); // Prevent unbounded log growth

  const logFd = fs.openSync(LOG_PATH, 'a');
  const child = fork(__filename, ['start', '--_daemon'], {
    detached: true,
    stdio: ['ignore', logFd, logFd, 'ipc'],
    env: { ...process.env },
  });

  child.disconnect(); // Drop IPC channel
  child.unref();      // Let parent exit
  console.log(`Daemon started (PID ${child.pid}).`);
}
```

**The `--_daemon` flag**: Internal flag (underscore prefix keeps it out of `--help`) so the child process knows it is the daemon, not the CLI.

### 10.2 Fastify as Daemon HTTP Layer

Fastify is the recommended HTTP framework for Node.js daemons:
- Boots in under 50ms
- Plugin system for modular architecture
- `onClose` hooks for graceful shutdown
- JSON schema validation built-in
- TypeScript-first

**Key configuration**: Set `logger: false` when stdout is redirected to a log file (prevents double-logging with Fastify's built-in pino logger). Bind to `127.0.0.1`, never `0.0.0.0`.

### 10.3 Common Pitfalls

**Unhandled rejections in intervals**: Node 22+ crashes on unhandled promise rejections. Every `setInterval` callback with async work must have `.catch()`:
```typescript
setInterval(() => {
  this.checkAll().catch(console.error); // .catch is load-bearing
}, 30_000);
```

**Shutdown ordering**: Stop producers before flushing consumers. A timer-based health checker writing during a storage flush causes data corruption.

**Log rotation**: A local daemon can easily generate 200MB+ log files. Implement simple rotation:
```typescript
function rotateLog(): void {
  try {
    const stats = fs.statSync(LOG_PATH);
    if (stats.size > 10 * 1024 * 1024) { // 10MB cap
      const backup = LOG_PATH + '.1';
      if (fs.existsSync(backup)) fs.unlinkSync(backup);
      fs.renameSync(LOG_PATH, backup);
    }
  } catch { /* first run, no log yet */ }
}
```

### 10.4 CLI Command Structure

The standard daemon control commands:

```
myapp start       # Fork daemon, verify health, print status
myapp stop        # Send SIGTERM, remove PID file
myapp restart     # stop + wait 500ms (port release) + start
myapp status      # Read PID + hit /health endpoint
myapp foreground  # Run daemon in current terminal (debugging)
myapp logs        # Tail the daemon log file
```

---

## 11. Contract-First CLI Development

### 11.1 Spec-Driven Development (SDD)

SDD is the methodology most aligned with ProjectOS's contract-first architecture:

**Definition**: Specifications are the primary development artifact from which code is derived. The specification is the source of truth, not the implementation.

**The SDD Loop**:
1. Write the spec (schema, contract, API definition)
2. Generate/validate code against the spec
3. When requirements change, update the spec first
4. Code follows the spec, not the reverse

**GitHub Spec Kit** workflow:
1. `Constitution` -- immutable project principles
2. `Specify` -- describe what to build
3. `Plan` -- technical implementation plan
4. `Tasks` -- generate actionable task lists
5. `Implement` -- execute the build

### 11.2 Zod Schemas as CLI Contract

ProjectOS already defines all types as Zod schemas. This directly enables contract-first CLI generation:

```typescript
// In @projectos/contracts
const DeployCommandSchema = z.object({
  environment: z.enum(['staging', 'production']),
  tag: z.string().default('latest'),
  dryRun: z.boolean().default(false),
});

// Generated CLI command from schema
// - Arguments derived from required fields
// - Flags derived from optional fields with defaults
// - Validation is the schema's .parse()
// - Help text derived from schema descriptions
// - JSON output schema is the schema itself
```

**The vision**: Zod schemas generate:
1. CLI command definitions (arguments, flags, validation)
2. JSON Schema for output format contracts
3. MCP tool definitions (inputSchema)
4. TypeScript types (z.infer)
5. Documentation

### 11.3 From Schema to MCP Tool

The Cobra + MCP integration research shows that ~80% of an MCP tool schema can be auto-generated from CLI command metadata. With Zod schemas as the source of truth:

```typescript
// Schema
const ListResourcesSchema = z.object({
  type: z.enum(['source', 'destination', 'pipeline']),
  status: z.enum(['active', 'paused', 'error']).optional(),
  limit: z.number().default(50),
});

// Auto-generated MCP tool
{
  "name": "list-resources",
  "description": "List resources filtered by type and status",
  "inputSchema": zodToJsonSchema(ListResourcesSchema)
}

// Auto-generated CLI command
// myapp resource list --type source --status active --limit 50 --json
```

---

## 12. Architectural Recommendations for ProjectOS

Based on the research findings, here are the patterns most relevant to ProjectOS:

### 12.1 Architecture: Contract-First CLI + Daemon

```
@projectos/contracts (Zod schemas -- single source of truth)
       |
       +---> @projectos/cli (generated CLI commands from schemas)
       |         |
       |         +---> thin client, translates commands to API calls
       |         +---> structured output (--json flag on every command)
       |         +---> exit codes, non-interactive mode, help text
       |
       +---> @projectos/daemon (background service)
       |         |
       |         +---> Fastify HTTP on 127.0.0.1 (or Unix socket)
       |         +---> health check endpoint
       |         +---> PID file management
       |         +---> graceful shutdown
       |
       +---> @projectos/mcp (MCP server for AI agent read path)
                 |
                 +---> derived from same Zod schemas
                 +---> read-only system exploration
                 +---> tool schemas auto-generated from contracts
```

### 12.2 Framework Choice

**For the CLI layer**: Commander.js for simplicity, or oclif if plugin extensibility is needed. Commander.js is the pragmatic choice for an initial build; oclif can be adopted later if the plugin requirement materializes.

**For the daemon layer**: Fastify 5 for HTTP, Node.js `net` module for Unix sockets if needed.

**For config management**: Zod schemas validating merged config from files + env vars + CLI flags, following the standard precedence order.

### 12.3 IPC Strategy

**Default**: TCP loopback on `127.0.0.1:PORT` for cross-platform compatibility.
**Optional**: Unix domain sockets behind a transport abstraction for Linux/macOS performance.
**Contract**: All IPC messages use JSON, validated by Zod schemas from `@projectos/contracts`.

### 12.4 AI-Agent Readiness

From day one:
- Every command supports `--json` for structured output
- Exit codes are semantic and documented
- Non-interactive mode is the default for non-TTY environments
- Output schemas are versioned and tested in CI
- MCP tool definitions are auto-generated from the same Zod schemas that define CLI commands
- Help text is comprehensive with examples (agents read it)

### 12.5 Process Lifecycle

Implement the self-managing daemon pattern:
- `start` / `stop` / `restart` / `status` commands
- PID file with signal-0 liveness check
- Health endpoint for boot verification
- Graceful shutdown with correct ordering (producers -> consumers)
- Log rotation for local daemon logs
- `--foreground` flag for debugging

---

## 13. Sources

**CLI + Daemon Architecture**:
- [Docker Architecture: Client, Daemon, Registry](https://dzone.com/articles/how-do-the-docker-client-and-docker-serves-work)
- [Docker Architecture Explained - GeeksforGeeks](https://www.geeksforgeeks.org/devops/architecture-of-docker/)
- [tailscaled daemon - Tailscale Docs](https://tailscale.com/docs/reference/tailscaled)
- [Kubernetes Architecture + How kubectl Works](https://kshitij-tripathi.medium.com/kubernetes-architecture-explained-how-kubectl-works-under-the-hood-04971ff53a5f)

**IPC Patterns**:
- [Node.js Developer's Guide to Unix Domain Sockets: 50% Lower Latency](https://nodevibe.substack.com/p/the-nodejs-developers-guide-to-unix)
- [Inter-process communication with gRPC and Unix domain sockets - Microsoft](https://learn.microsoft.com/en-us/aspnet/core/grpc/interprocess-uds)
- [Essential Patterns for Inter-Service Communication in Node.js](https://dev.to/jefersoneiji/essential-patterns-for-inter-service-communication-in-nodejs-microservices-an4)

**CLI Frameworks**:
- [How to Build a CLI with Node.js: Commander vs yargs vs oclif](https://www.pkgpulse.com/blog/how-to-build-cli-nodejs-commander-yargs-oclif)
- [CLI Framework Comparison: Commander vs Yargs vs Oclif](https://www.grizzlypeaksoftware.com/library/cli-framework-comparison-commander-vs-yargs-vs-oclif-utxlf9v9)
- [oclif, Ink, Rust, and the Framework Decision That Shapes Everything](https://levelup.gitconnected.com/oclif-ink-rust-and-the-framework-decision-that-shapes-everything-13f2c18539ec)
- [oclif: The Open CLI Framework](https://oclif.github.io/)
- [Salesforce CLI Architecture](https://github.com/salesforcecli/cli/blob/main/ARCHITECTURE.md)
- [Extending a Cobra CLI into an MCP Server and AI Agent](https://github.com/spf13/cobra/issues/2362)

**Process Management**:
- [Running a Node.js Daemon with Fastify (No PM2, No systemd)](https://dev.to/silverstream/running-a-nodejs-daemon-with-fastify-no-pm2-no-systemd-99i)
- [Graceful Shutdown in Node.js](https://dev.to/superiqbal7/graceful-shutdown-in-nodejs-handling-stranger-danger-29jo)
- [Don't Just Pull the Plug: The Art of Graceful Shutdown in Node.js](https://nodevibe.substack.com/p/dont-just-pull-the-plug-the-art-of)
- [Health Checks and Graceful Shutdown - Express.js](https://expressjs.com/en/advanced/healthcheck-graceful-shutdown.html)
- [How to Build a Graceful Shutdown Handler in Node.js - OneUptime](https://oneuptime.com/blog/post/2026-01-06-nodejs-graceful-shutdown-handler/view)
- [Complete Guide to Node.js Process Management with PM2](https://blog.appsignal.com/2022/03/09/a-complete-guide-to-nodejs-process-management-with-pm2.html)

**AI/LLM-Optimized CLI Design**:
- [Keep the Terminal Relevant: Patterns for AI Agent Driven CLIs - InfoQ](https://www.infoq.com/articles/ai-agent-cli/)
- [AI agents need two interfaces: CLI and MCP - RudderStack](https://www.rudderstack.com/blog/ai-agents-cli-mcp-design-pattern/)
- [Rethinking CLI interfaces for AI](https://www.notcheckmark.com/2025/07/rethinking-cli-interfaces-for-ai/)
- [Writing CLI Tools That AI Agents Actually Want to Use](https://dev.to/uenyioha/writing-cli-tools-that-ai-agents-actually-want-to-use-39no)
- [Why CLI Tools Are Beating MCP for AI Agents](https://jannikreinhard.com/2026/02/22/why-cli-tools-are-beating-mcp-for-ai-agents/)
- [How to Build CLI Tools That AI Agents Use - Starkslab](https://starkslab.com/notes/build-cli-tools-ai-agents-analytics)
- [Command-Based Interaction, CLI/TUI Design and LLM - X-CMD](https://www.x-cmd.com/start/cli-tui-llm/)

**Contract-First / Spec-Driven Development**:
- [Spec-Driven Development: From Code to Contract in the Age of AI](https://arxiv.org/html/2602.00180v1)
- [Spec-driven development with AI: GitHub Spec Kit](https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/)
- [Understanding Spec-Driven-Development: Kiro, spec-kit, and Tessl - Martin Fowler](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- [What Is Spec-Driven Development? - Augment Code](https://www.augmentcode.com/guides/what-is-spec-driven-development)
- [Diving Into Spec-Driven Development With GitHub Spec Kit - Microsoft](https://developer.microsoft.com/blog/spec-driven-development-spec-kit)

**Configuration Management**:
- [Best Practices for Per-Environment Configuration in JS/TS](https://raulmelo.me/en/blog/best-practices-for-handling-per-environment-config-js-ts-applications)
- [Configuration Precedence Discussion - yargs](https://github.com/yargs/yargs/issues/627)
- [AWS CLI Environment Variables Precedence](https://docs.aws.amazon.com/cli/v1/userguide/cli-configure-envvars.html)

**Cross-Platform**:
- [Installing a Node.js Application as a Windows Service](https://dev.to/petereysermans/installing-a-node-js-application-as-a-windows-service-28j7)
- [Node.js Application as a Service - Tibbo](https://tibbo.com/linux/nodejs/service-file.html)

**TypeScript / Zod**:
- [Zod: TypeScript-first schema validation - GitHub](https://github.com/colinhacks/zod)
- [zli: CLI parser built with TypeScript and Zod](https://github.com/robingenz/zli)
- [Building AI Coding Agents for the Terminal - OpenDev (arXiv)](https://arxiv.org/html/2603.05344v1)
