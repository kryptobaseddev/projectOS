/**
 * @packageDocumentation
 *
 * CLI domain contracts for projectOS.
 *
 * @remarks
 * Re-exports command, config, health, service, and transport schemas
 * and their inferred types for the CLI-daemon IPC layer.
 */

export {
	MessageType,
	IpcRequest,
	IpcResponse,
	IpcEvent,
	type MessageType as MessageTypeType,
	type IpcRequest as IpcRequestType,
	type IpcResponse as IpcResponseType,
	type IpcEvent as IpcEventType,
} from './command.schema.js';

export {
	DaemonConfig,
	CliConfig,
	type DaemonConfig as DaemonConfigType,
	type CliConfig as CliConfigType,
} from './config.schema.js';

export {
	ServiceStatus,
	ServiceHealth,
	DaemonHealth,
	type ServiceStatus as ServiceStatusType,
	type ServiceHealth as ServiceHealthType,
	type DaemonHealth as DaemonHealthType,
} from './health.schema.js';

export {
	ServiceInfo,
	ServiceCommand,
	type ServiceInfo as ServiceInfoType,
	type ServiceCommand as ServiceCommandType,
} from './service.schema.js';

export {
	TransportType,
	ServerCapabilities,
	type TransportType as TransportTypeType,
	type ServerCapabilities as ServerCapabilitiesType,
} from './transport.schema.js';
