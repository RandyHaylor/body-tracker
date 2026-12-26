import { openIndexedDbKeyValueStoreDatabase } from './openIndexedDbKeyValueStoreDatabase.js';
import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js';

export async function getValueByKeyFromIndexedDbKeyValueStore(key) {
  const databaseConnection = await openIndexedDbKeyValueStoreDatabase();
  const readOnlyTransaction = databaseConnection.transaction('keyval', 'readonly');
  const keyValueObjectStore = readOnlyTransaction.objectStore('keyval');
  return promisifyIndexedDbRequest(keyValueObjectStore.get(key));
}
