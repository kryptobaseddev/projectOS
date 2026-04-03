import type { IOError, Result } from '@projectos/io';
import { type ArgsDef, type CommandDef, defineCommand } from 'citty';
import type { ZodDefault, ZodEnum, ZodObject, ZodOptional, ZodRawShape, ZodTypeAny } from 'zod';
import { EXIT_CODES, createOutput } from './output.js';

/**
 * Convert a Zod object schema into Citty argument definitions.
 *
 * @remarks
 * Iterates over the Zod shape, unwrapping `ZodDefault` and `ZodOptional`
 * wrappers to extract type names, default values, and descriptions. Boolean
 * fields map to Citty boolean args; enums map to string args with value hints;
 * all other types map to plain string args.
 *
 * @example
 * ```typescript
 * import { z } from 'zod';
 * const schema = z.object({ port: z.number().default(3000).describe('Server port') });
 * const args = zodToCittyArgs(schema);
 * ```
 *
 * @param schema - Zod object schema to convert
 * @returns Citty argument definitions derived from the schema
 */
export function zodToCittyArgs(schema: ZodObject<ZodRawShape>): ArgsDef {
	const shape = schema.shape;
	const args: ArgsDef = {};

	for (const [key, zodType] of Object.entries(shape) as Array<[string, ZodTypeAny]>) {
		let innerType = zodType;
		let defaultValue: unknown = undefined;
		let isRequired = true;

		// Unwrap ZodDefault
		if (innerType._def.typeName === 'ZodDefault') {
			defaultValue = (innerType as ZodDefault<any>)._def.defaultValue();
			innerType = (innerType as ZodDefault<any>)._def.innerType;
			isRequired = false;
		}

		// Unwrap ZodOptional
		if (innerType._def.typeName === 'ZodOptional') {
			innerType = (innerType as ZodOptional<any>)._def.innerType;
			isRequired = false;
		}

		const description = zodType.description ?? '';
		const typeName = innerType._def.typeName;

		if (typeName === 'ZodBoolean') {
			args[key] = {
				type: 'boolean',
				description,
				default: defaultValue as boolean | undefined,
			};
		} else if (typeName === 'ZodEnum') {
			const values = (innerType as ZodEnum<any>)._def.values as string[];
			args[key] = {
				type: 'string',
				description: `${description} (${values.join(' | ')})`,
				default: defaultValue as string | undefined,
				required: isRequired,
			};
		} else {
			// string, number, and everything else arrives as string from CLI
			args[key] = {
				type: 'string',
				description,
				default: defaultValue !== undefined ? String(defaultValue) : undefined,
				required: isRequired,
			};
		}
	}

	return args;
}

/**
 * Options for building a Citty command backed by a Zod schema.
 *
 * @remarks
 * Bundles together the command metadata, a Zod input schema for validation,
 * and an async handler that receives the validated input.
 */
export interface ZodCommandOptions {
	/** Command name shown in CLI help output. */
	name: string;
	/** Human-readable description of what the command does. */
	description: string;
	/** Zod object schema used to validate and parse CLI arguments. */
	inputSchema: ZodObject<ZodRawShape>;
	/** Async handler invoked with the Zod-validated input, returning a Result. */
	handler: (parsed: unknown) => Promise<Result<unknown, IOError>>;
}

/**
 * Build a complete Citty command from a Zod schema.
 *
 * @remarks
 * Converts the Zod schema to Citty args via {@link zodToCittyArgs}, adds
 * built-in `--json`, `--quiet`, and `--verbose` flags, validates input with
 * Zod at runtime, and delegates to the handler. Errors are surfaced through
 * the output handler in either JSON or human-readable format.
 *
 * @example
 * ```typescript
 * const opts: ZodCommandOptions = {
 *   name: 'greet',
 *   description: 'Say hello',
 *   inputSchema: z.object({ name: z.string() }),
 *   handler: async (input) => ok(`Hello, ${input.name}!`),
 * };
 * const cmd = zodToCommand(opts);
 * ```
 *
 * @see {@link zodToCittyArgs}
 *
 * @param options - Command name, description, Zod schema, and handler
 * @returns A Citty CommandDef ready to be registered with a CLI application
 */
export function zodToCommand(options: ZodCommandOptions) {
	const args = zodToCittyArgs(options.inputSchema);

	return defineCommand({
		meta: {
			name: options.name,
			description: options.description,
		},
		args: {
			...args,
			json: { type: 'boolean', description: 'Output as JSON', default: false },
			quiet: { type: 'boolean', description: 'Suppress non-essential output', default: false },
			verbose: { type: 'boolean', description: 'Verbose output', default: false },
		},
		async run({ args: rawArgs }) {
			const output = createOutput(!!rawArgs.json);

			// Validate with Zod
			const parsed = options.inputSchema.safeParse(rawArgs);
			if (!parsed.success) {
				output.error('VALIDATION', 'Invalid arguments', {
					issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
				});
				output.exit(EXIT_CODES.VALIDATION);
			}

			const result = await options.handler(parsed.data);

			if (result.ok) {
				output.success(result.value);
			} else {
				output.error(result.error.code, result.error.message, result.error.context);
				output.exit(EXIT_CODES.ERROR);
			}
		},
	});
}
