/**
 * @packageDocumentation
 *
 * Internal scaffold generators for the `pos init` command.
 *
 * @remarks
 * These modules build the file tree for a newly scaffolded projectOS project.
 * They are not part of the public CLI API — consumers should invoke `pos init`
 * rather than importing these functions directly.
 *
 * @internal
 */

export { createFileWriter, type FileWriter } from './files.js';
export { capitalize, entityName, schemaFileName } from './names.js';
export { generateDomainSchema, generateContractsIndex } from './schema.js';
export { generatePackage } from './packages.js';
export { generateRouteFile, generateApiEntry } from './api-routes.js';
export { generateRootConfigs } from './root-config.js';
export { generateAgentsMd, generateManifest } from './docs.js';
export { generateDatabasePackage } from './database.js';
export { generateFrontendPackage } from './frontend.js';
