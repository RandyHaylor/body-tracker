import { changeValuesInOneTransaction } from './changeValuesInOneTransaction.js';

export async function setValueByKeyInIndexedDbKeyValueStore(key, value) {
  await changeValuesInOneTransaction([{ key, value }]);
}
