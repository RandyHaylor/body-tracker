import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js';
import { deleteValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/deleteValueByKeyFromIndexedDbKeyValueStore.js';

const STASH_KEY = 'toMerge';

export async function retrieveAndClearStashedIncomingEncryptedUserDataBlob() {
  const value = await getValueByKeyFromIndexedDbKeyValueStore(STASH_KEY);
  if (value === undefined) {
    return undefined;
  }
  await deleteValueByKeyFromIndexedDbKeyValueStore(STASH_KEY);
  return value;
}
