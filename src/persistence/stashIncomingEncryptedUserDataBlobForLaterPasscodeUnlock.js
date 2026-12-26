import { setValueByKeyInIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/setValueByKeyInIndexedDbKeyValueStore.js';

const STASH_KEY = 'toMerge';

export async function stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock(encryptedBlob) {
  await setValueByKeyInIndexedDbKeyValueStore(STASH_KEY, encryptedBlob);
}
