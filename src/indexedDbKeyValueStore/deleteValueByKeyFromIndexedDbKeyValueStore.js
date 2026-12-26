import { openIndexedDbKeyValueStoreDatabase } from './openIndexedDbKeyValueStoreDatabase.js';
import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js';

export async function deleteValueByKeyFromIndexedDbKeyValueStore(key) {
  const databaseConnection = await openIndexedDbKeyValueStoreDatabase();
  const readWriteTransaction = databaseConnection.transaction('keyval', 'readwrite');
  const keyValueObjectStore = readWriteTransaction.objectStore('keyval');
  keyValueObjectStore.delete(key);
  await promisifyIndexedDbRequest(readWriteTransaction);
}
