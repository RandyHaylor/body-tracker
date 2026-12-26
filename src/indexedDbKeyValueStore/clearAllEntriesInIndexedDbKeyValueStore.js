import { openIndexedDbKeyValueStoreDatabase } from './openIndexedDbKeyValueStoreDatabase.js';
import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js';

export async function clearAllEntriesInIndexedDbKeyValueStore() {
  const databaseConnection = await openIndexedDbKeyValueStoreDatabase();
  const readWriteTransaction = databaseConnection.transaction('keyval', 'readwrite');
  const keyValueObjectStore = readWriteTransaction.objectStore('keyval');
  keyValueObjectStore.clear();
  await promisifyIndexedDbRequest(readWriteTransaction);
}
