# IndexedDB Key-Value Store (in-house)

A minimal Promise-based key-value API over IndexedDB. ~50 lines of vanilla JS, no third-party dependency at runtime.

## Origin

Behavior modeled on `idb-keyval` v6.2.2 (Apache-2.0 licensed by Jake Archibald, https://github.com/jakearchibald/idb-keyval), which v1 of this app used. We chose to implement our own ~50-line equivalent rather than vendor a third-party module, so every line of code that runs in the user's browser is auditable here in this repo. No `third_party/` dependency, no build step, no compiled output.

## v1 data continuity

The v1 default database name (`keyval-store`) and object store name (`keyval`) are preserved verbatim. Users upgrading from v1 read and write the same IndexedDB records — keys like `user-salt`, `user-data-encrypted`, `device-specific-user-settings`, `toMerge` — without any migration step.

## Why a separate folder

This module lives under `src/indexedDbKeyValueStore/` in isolation so it can be swapped out (e.g., for a different storage backend) without touching consumers. Consumers MUST import individual functions and never reach inside the module's internals.

## Public API

Two surfaces are exported. Pick one and stay consistent within a consumer module.

### Verbose-named API (preferred for our own code)

- `getValueByKeyFromIndexedDbKeyValueStore(key)` → `Promise<value | undefined>`
- `setValueByKeyInIndexedDbKeyValueStore(key, value)` → `Promise<void>`
- `deleteValueByKeyFromIndexedDbKeyValueStore(key)` → `Promise<void>`
- `clearAllEntriesInIndexedDbKeyValueStore()` → `Promise<void>`

### `idb-keyval`-compatible interface (swap-out boundary)

`./idbKeyvalCompatibleInterface.js` re-exports the same four functions under their upstream names:

- `get(key)`, `set(key, value)`, `del(key)`, `clear()`

Function signatures, parameter order, and return shapes match `idb-keyval` v6.2.2 exactly. To swap this module out for the upstream package, every consumer that imports from `./idbKeyvalCompatibleInterface.js` only needs that import path changed to `idb-keyval` (and the package vendored / installed). No call-site changes.

That alias file is the single sanctioned exception to the project's "one exported function per file" rule, and exists for exactly this swap-out purpose.

### Internal helpers

The lower-level helpers (`openIndexedDbKeyValueStoreDatabase`, `promisifyIndexedDbRequest`) are exported for tests but are not part of the public consumer API.

## Not implemented (not used by v1)

`setMany`, `getMany`, `update`, `delMany`, `keys`, `values`, `entries` from idb-keyval. Add new files only when a real consumer needs them — one function per file, named after the function.

## Tests

See `tests/indexedDbKeyValueStore/` (TDD'd — every public function has a fake-IndexedDB jsdom test).
