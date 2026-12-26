// Deliberate exception to the project rule of "one exported function per file".
// This file exists ONLY to mirror the public interface of `idb-keyval` v6.2.2
// (https://github.com/jakearchibald/idb-keyval) so that, if we ever decide to
// swap this in-house module out for the upstream package, consumers can do it
// by changing a single import path. Internal callers should prefer the verbose
// names; this shim is the single supported swap-out boundary.

import { getValueByKeyFromIndexedDbKeyValueStore } from './getValueByKeyFromIndexedDbKeyValueStore.js';
import { setValueByKeyInIndexedDbKeyValueStore } from './setValueByKeyInIndexedDbKeyValueStore.js';
import { deleteValueByKeyFromIndexedDbKeyValueStore } from './deleteValueByKeyFromIndexedDbKeyValueStore.js';
import { clearAllEntriesInIndexedDbKeyValueStore } from './clearAllEntriesInIndexedDbKeyValueStore.js';

export const get = getValueByKeyFromIndexedDbKeyValueStore;
export const set = setValueByKeyInIndexedDbKeyValueStore;
export const del = deleteValueByKeyFromIndexedDbKeyValueStore;
export const clear = clearAllEntriesInIndexedDbKeyValueStore;
