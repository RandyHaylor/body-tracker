import { changeValuesInOneTransaction } from './changeValuesInOneTransaction.js';

export async function deleteValueByKeyFromIndexedDbKeyValueStore(key) {
  await changeValuesInOneTransaction([{ key, isDeleted: true }]);
}
