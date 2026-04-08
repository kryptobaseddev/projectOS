# Changelog

All notable changes to projectOS will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Calendar Versioning](https://calver.org/) using the
`YYYY.M.MICRO` format.

## [Unreleased]

## [2026.4.1] - 2026-04-08

### Fixed
- Remove `@projectos/*` workspace entries from runtime `dependencies` — they are bundled into `dist/index.js` via tsup `noExternal` at build time and must not be declared as npm install-time deps (previous `2026.4.0` publish leaked `workspace:*` specifiers, which fail to resolve outside the monorepo).

### Changed
- `@projectos/*` workspace packages moved to `devDependencies` in `packages/cli/package.json` so they remain linked during local development but are excluded from the published package.

## [2026.4.0] - 2026-04-08 [DEPRECATED]

### Added
- Initial public release of the `projectos` CLI to npm as a single bundled package
- `pos` command binary exposing `init`, `codegen`, `validate`, `dev`, `manifest`, and `daemon` subcommands
- Contract-first scaffolding: Zod schemas as single source of truth, derived JSON Schema and SDK barrel
- First-party JSON Schema generation via Zod v4 `z.toJSONSchema()` (replaces `zod-to-json-schema`)
- VersionGuard CalVer enforcement (`YYYY.M.MICRO`) with pre-commit, pre-push, and post-tag hooks
- Forge-ts strict prepublish checks in publish flow

### Changed
- Bumped all monorepo packages to `2026.4.0` under Calendar Versioning
- Upgraded Zod from `^3.24.0` to `^4.3.6` across all packages
- CLI now reads its version at runtime from its own `package.json`
- `@projectos/*` workspace packages are bundled into the published `projectos` package via `tsup` `noExternal`
- `z.record(X)` calls migrated to two-argument form `z.record(z.string(), X)` for Zod v4 compatibility
- `ZodTypeAny` type imports replaced with `ZodType` per Zod v4
- `packages/cli-kernel` uses Zod v4 public `def` API and `instanceof` checks for schema introspection

### Removed
- `zod-to-json-schema` dependency (replaced by Zod v4 built-in)
- Top-level direct-execution block in `@projectos/codegen` (superseded by the `pos codegen` subcommand)
- `pos-codegen` bin entry from `@projectos/codegen` package

### Notes
- Only the `projectos` package is published to npm. All other `@projectos/*` packages remain private workspace packages bundled into `projectos` at build time.
- Requires Node.js `>=22.0.0`.

[Unreleased]: https://github.com/kryptobaseddev/projectOS/compare/v2026.4.1...HEAD
[2026.4.1]: https://github.com/kryptobaseddev/projectOS/releases/tag/v2026.4.1
[2026.4.0]: https://github.com/kryptobaseddev/projectOS/releases/tag/v2026.4.0
