import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js';

let cachedDatabaseConnectionPromise;

export function openIndexedDbKeyValueStoreDatabase() {
  if (cachedDatabaseConnectionPromise) return cachedDatabaseConnectionPromise;

  const openDatabaseRequest = indexedDB.open('keyval-store');
  openDatabaseRequest.onupgradeneeded = () => {
    openDatabaseRequest.result.createObjectStore('keyval');
  };

  cachedDatabaseConnectionPromise = promisifyIndexedDbRequest(openDatabaseRequest);

  cachedDatabaseConnectionPromise.then(
    (databaseConnection) => {
      databaseConnection.onclose = () => {
        cachedDatabaseConnectionPromise = undefined;
      };
      databaseConnection.onversionchange = () => {
        databaseConnection.close();
        cachedDatabaseConnectionPromise = undefined;
      };
    },
    () => {
      cachedDatabaseConnectionPromise = undefined;
    },
  );

  return cachedDatabaseConnectionPromise;
}
