// One calculation in a worker of its own (see argon2idWorker.js for the requests and
// answers). Rejects if the browser can't do it, for example without WebAssembly or
// with too little memory.

export function askArgon2idWorker(request) {
  return new Promise((resolve, reject) => {
    const argon2idWorker = new Worker(new URL('./argon2idWorker.js', import.meta.url), { type: 'module' })
    argon2idWorker.onmessage = function endWithAnswer({ data: answer }) {
      argon2idWorker.terminate()
      if (answer.hasFailed) reject(new Error('The calculation failed'))
      else resolve(answer)
    }
    argon2idWorker.onerror = function endWithoutAnswer() {
      argon2idWorker.terminate()
      reject(new Error('The worker does not start'))
    }
    argon2idWorker.postMessage(request)
  })
}
