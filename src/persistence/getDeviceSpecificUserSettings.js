import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js';

const DEVICE_SPECIFIC_USER_SETTINGS_KEY = 'device-specific-user-settings';

export async function getDeviceSpecificUserSettings() {
  const settings = await getValueByKeyFromIndexedDbKeyValueStore(DEVICE_SPECIFIC_USER_SETTINGS_KEY);
  return settings || null;
}
