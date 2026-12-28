// The example for Argon2id in RFC 9106, section 5.3: whoever gets this result has
// calculated correctly.

export const RFC_9106_EXAMPLE = {
  input: {
    password: new Uint8Array(32).fill(1), salt: new Uint8Array(16).fill(2),
    secret: new Uint8Array(8).fill(3), associatedData: new Uint8Array(12).fill(4),
    memoryKiB: 32, iterations: 3, parallelism: 4, outputByteLength: 32
  },
  resultInHex: '0d640df58d78766c08c037a34a8b53c9d01ef0452d75b65eb52520e96b01e659'
}
