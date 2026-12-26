import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js';

const STASH_KEY = 'toMerge';

export async function checkWhetherIncomingEncryptedUserDataBlobIsStashed() {
  const value = await getValueByKeyFromIndexedDbKeyValueStore(STASH_KEY);
  return value !== undefined;
}
