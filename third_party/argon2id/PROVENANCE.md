# argon2id

Argon2id ([RFC 9106](https://www.rfc-editor.org/rfc/rfc9106.html)), made for OpenPGP.js and maintained by Proton. Browsers have no Argon2id of their own yet.

**What it is for:** the key that encrypts the user's data, from the passcode. Used only in `src/encryption/calculateArgon2id.js`.

| | |
|---|---|
| **Source** | https://github.com/openpgpjs/argon2id |
| **Version** | 1.0.1, released 2023-08-03 |
| **Taken from** | https://registry.npmjs.org/argon2id/-/argon2id-1.0.1.tgz, on 2026-12-27 |
| **Hash of the package** | `sha512-rsiD3lX+0L0CsiZARp3bf9EGxprtuWAT7PpiJd+Fk53URV0/USOQkBIP1dLTV8t6aui0ECbymQ9W9YCcTd6XgA==`, as the registry gives it |
| **License** | MIT, see `LICENSE`. Parts of `wasm.c` are from the reference implementation of Argon2 (CC0) |

## Files

Unchanged. Left out: the start file for bundlers, type definitions, readme and `package.json`. `wasm.c` is the source of the two WebAssembly files and is not used by the app.

| File | SHA-256 |
|---|---|
| `LICENSE` | `457b71e8418883a7c7558fb2493c2c0ca981e445f1394ae4c8b3295d2bb8f58c` |
| `dist/no-simd.wasm` | `1f16d8de5a6d8a3a4fad5885c4784f57713d3626fd7d55f852fd79ecadbc4f8e` |
| `dist/simd.wasm` | `50647e10fc8e0adba4f60726f3f0d77db0e3c73516b05a83ad10390b3a8b4b0e` |
| `lib/argon2id.js` | `b8bc291837a1379336110f6a30f0f68bce7a88a17299a8980ae4cb9b7dbc20b4` |
| `lib/blake2b.js` | `db62f6c855236a248e2dedfd7b9e09c60406377488246e834b2c6747e1ea58f9` |
| `lib/setup.js` | `a5f0ed495e7b810ffc3629146d280e69c2ff40bab9e7881ad9a92629c4b4d047` |
| `lib/wasm.c` | `2c755f48b31000e449b90020f247bfbedbc53d28cffde3d68daf8e62389fd7c9` |

`tests/encryption/argon2idLibrary.test.js` compares these hashes and runs the test of the RFC. **Not checked:** whether the WebAssembly files come from `wasm.c`. They were not rebuilt.

## Good to know

**It leaves its memory filled.** Its readme says that the memory is cleared after a run, but only a small part is. The key could be worked out from the rest. `src/encryption/calculateArgon2id.js` therefore overwrites all of it.
