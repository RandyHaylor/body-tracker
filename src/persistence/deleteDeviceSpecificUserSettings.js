import { deleteValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/deleteValueByKeyFromIndexedDbKeyValueStore.js';
import { applySecureKeyboardSettings } from '../secureInput/secureKeyboardSettingsState.js';

const DEVICE_SPECIFIC_USER_SETTINGS_KEY = 'device-specific-user-settings';

export async function deleteDeviceSpecificUserSettings() {
  await deleteValueByKeyFromIndexedDbKeyValueStore(DEVICE_SPECIFIC_USER_SETTINGS_KEY);
  applySecureKeyboardSettings(null);
}
