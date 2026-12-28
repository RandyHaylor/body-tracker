import { runBytesThroughStream } from './runBytesThroughStream.js'

export function compressTextToBytes(text) {
  return runBytesThroughStream(new TextEncoder().encode(text), new CompressionStream('gzip'))
}
