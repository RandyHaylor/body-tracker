import { runBytesThroughStream } from './runBytesThroughStream.js'

export async function decompressBytesToText(compressedBytes) {
  return new TextDecoder().decode(await runBytesThroughStream(compressedBytes, new DecompressionStream('gzip')))
}
