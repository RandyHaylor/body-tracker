import { deleteValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/deleteValueByKeyFromIndexedDbKeyValueStore.js';

const STASH_KEY = 'toMerge';

export async function clearStashedIncomingEncryptedUserDataBlob() {
  await deleteValueByKeyFromIndexedDbKeyValueStore(STASH_KEY);
}
