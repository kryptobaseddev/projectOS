/**
 * @packageDocumentation
 *
 * Core domain contracts for projectOS.
 *
 * @remarks
 * Re-exports result, error, metadata, and pagination schemas and their inferred types.
 */

export {
	ResultOk,
	ResultErr,
	Result,
	type ResultOk as ResultOkType,
	type ResultErr as ResultErrType,
	type Result as ResultType,
} from './result.schema.js';

export {
	ErrorCode,
	ErrorEnvelope,
	ValidationError,
	ValidationResult,
	type ErrorCode as ErrorCodeType,
	type ErrorEnvelope as ErrorEnvelopeType,
	type ValidationError as ValidationErrorType,
	type ValidationResult as ValidationResultType,
} from './error.schema.js';

export {
	Id,
	Timestamps,
	SoftDeletable,
	AuditMeta,
	Versioned,
	type Id as IdType,
	type Timestamps as TimestampsType,
	type SoftDeletable as SoftDeletableType,
	type AuditMeta as AuditMetaType,
	type Versioned as VersionedType,
} from './metadata.schema.js';

export {
	OffsetPagination,
	CursorPagination,
	PageInfo,
	type OffsetPagination as OffsetPaginationType,
	type CursorPagination as CursorPaginationType,
	type PageInfo as PageInfoType,
} from './pagination.schema.js';
