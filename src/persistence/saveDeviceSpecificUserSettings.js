import { setValueByKeyInIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/setValueByKeyInIndexedDbKeyValueStore.js';

const DEVICE_SPECIFIC_USER_SETTINGS_KEY = 'device-specific-user-settings';

export async function saveDeviceSpecificUserSettings(settings) {
  await setValueByKeyInIndexedDbKeyValueStore(DEVICE_SPECIFIC_USER_SETTINGS_KEY, settings);
}
