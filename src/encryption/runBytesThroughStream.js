// Runs bytes through one of the browser's streams, such as a CompressionStream, and
// returns all bytes that come out. Throws if the stream refuses them.

export async function runBytesThroughStream(bytes, transformStream) {
  const writer = transformStream.writable.getWriter()
  const writing = Promise.all([writer.write(bytes), writer.close()])
  // What goes wrong is thrown by reading, too.
  writing.catch(() => {})
  const reader = transformStream.readable.getReader()
  const parts = []
  for (let part = await reader.read(); !part.done; part = await reader.read()) parts.push(part.value)
  await writing

  const allBytes = new Uint8Array(parts.reduce((byteCount, onePart) => byteCount + onePart.length, 0))
  let position = 0
  for (const onePart of parts) {
    allBytes.set(onePart, position)
    position += onePart.length
  }
  return allBytes
}
