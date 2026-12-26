import { openIndexedDbKeyValueStoreDatabase } from './openIndexedDbKeyValueStoreDatabase.js';
import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js';

export async function setValueByKeyInIndexedDbKeyValueStore(key, value) {
  const databaseConnection = await openIndexedDbKeyValueStoreDatabase();
  const readWriteTransaction = databaseConnection.transaction('keyval', 'readwrite');
  const keyValueObjectStore = readWriteTransaction.objectStore('keyval');
  keyValueObjectStore.put(value, key);
  await promisifyIndexedDbRequest(readWriteTransaction);
}
