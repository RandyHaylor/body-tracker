export function promisifyIndexedDbRequest(idbRequestOrTransaction) {
  return new Promise((resolve, reject) => {
    idbRequestOrTransaction.oncomplete = () => resolve(idbRequestOrTransaction.result);
    idbRequestOrTransaction.onsuccess = () => resolve(idbRequestOrTransaction.result);
    idbRequestOrTransaction.onabort = () => reject(idbRequestOrTransaction.error);
    idbRequestOrTransaction.onerror = () => reject(idbRequestOrTransaction.error);
  });
}
