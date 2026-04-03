/**
 * Length-prefixed JSON message framing.
 *
 * @remarks
 * Wire format: `[4B uint32 BE length][1B type][JSON payload]`.
 * Type bytes: `0x01` = request, `0x02` = response, `0x03` = event.
 */

/** Frame type byte indicating a request message (`0x01`). */
export const MSG_REQUEST = 0x01;
/** Frame type byte indicating a response message (`0x02`). */
export const MSG_RESPONSE = 0x02;
/** Frame type byte indicating an event message (`0x03`). */
export const MSG_EVENT = 0x03;

/**
 * Union of valid frame type byte values.
 *
 * @remarks
 * Corresponds to the single type byte in the wire format: request (`0x01`),
 * response (`0x02`), or event (`0x03`).
 */
export type FrameType = typeof MSG_REQUEST | typeof MSG_RESPONSE | typeof MSG_EVENT;

/**
 * Encode a typed payload into a length-prefixed binary frame.
 *
 * @remarks
 * Serializes the payload as JSON, then wraps it in the wire format:
 * 4-byte big-endian length prefix, 1-byte type indicator, followed by the
 * UTF-8 JSON body.
 *
 * @example
 * ```typescript
 * const frame = encodeMessage(MSG_REQUEST, { command: 'ping' });
 * socket.write(frame);
 * ```
 *
 * @param type - Frame type byte (request, response, or event)
 * @param payload - Arbitrary data to serialize as JSON
 * @returns A Buffer containing the complete wire-format frame
 */
export function encodeMessage(type: FrameType, payload: unknown): Buffer {
	const json = JSON.stringify(payload);
	const jsonBuf = Buffer.from(json, 'utf-8');
	const frame = Buffer.alloc(4 + 1 + jsonBuf.length);
	frame.writeUInt32BE(1 + jsonBuf.length, 0); // length = type byte + json
	frame.writeUInt8(type, 4);
	jsonBuf.copy(frame, 5);
	return frame;
}

/**
 * Decode a single frame from a buffer into its type and payload.
 *
 * @remarks
 * Returns `null` if the buffer does not contain a complete frame (i.e. the
 * buffer is shorter than the header or the declared payload length). Callers
 * should accumulate chunks and retry until a complete frame is available.
 *
 * @example
 * ```typescript
 * const result = decodeMessage(buffer);
 * if (result) {
 *   console.log(result.type, result.payload);
 * }
 * ```
 *
 * @param buffer - Buffer containing a potential wire-format frame
 * @returns The decoded frame type and payload, or `null` if the buffer is incomplete
 */
export function decodeMessage(buffer: Buffer): { type: FrameType; payload: unknown } | null {
	if (buffer.length < 5) return null;
	const length = buffer.readUInt32BE(0);
	if (buffer.length < 4 + length) return null;
	const type = buffer.readUInt8(4) as FrameType;
	const jsonStr = buffer.subarray(5, 4 + length).toString('utf-8');
	return { type, payload: JSON.parse(jsonStr) };
}

/**
 * Create a stateful frame reader that accumulates TCP chunks and yields complete frames.
 *
 * @remarks
 * TCP does not guarantee message boundaries, so data may arrive in arbitrary
 * chunks. This reader maintains an internal buffer and extracts complete frames
 * each time `push` is called, returning zero or more decoded frames per call.
 *
 * @example
 * ```typescript
 * const reader = createFrameReader();
 * socket.on('data', (chunk) => {
 *   const frames = reader.push(chunk);
 *   for (const frame of frames) {
 *     console.log(frame.type, frame.payload);
 *   }
 * });
 * ```
 *
 * @returns An object with a `push` method that accepts chunks and returns decoded frames
 */
export function createFrameReader(): {
	push(chunk: Buffer): Array<{ type: FrameType; payload: unknown }>;
} {
	let buffer = Buffer.alloc(0);

	return {
		push(chunk: Buffer) {
			buffer = Buffer.concat([buffer, chunk]);
			const frames: Array<{ type: FrameType; payload: unknown }> = [];

			while (buffer.length >= 5) {
				const length = buffer.readUInt32BE(0);
				const totalLength = 4 + length;
				if (buffer.length < totalLength) break;

				const frame = decodeMessage(buffer.subarray(0, totalLength));
				if (frame) frames.push(frame);
				buffer = buffer.subarray(totalLength);
			}

			return frames;
		},
	};
}
