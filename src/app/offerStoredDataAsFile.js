// Offers the stored data as a data file (.btenc), and notes that it is saved.

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { createEncryptedUserDataFile } from '../persistence/createEncryptedUserDataFile.js'
import { offerFileForDownload } from '../report/offerFileForDownload.js'

export async function offerStoredDataAsFile({ mountElement }) {
  const createdFile = await createEncryptedUserDataFile()
  if (!createdFile) throw new Error('there is no stored data to export')
  offerFileForDownload(mountElement.ownerDocument, createdFile)
  await changeValuesInOneTransaction([{
    key: 'device-specific-user-settings', buildValue: (storedSettings) => ({ ...storedSettings, lastLocalFileExportTimestamp: new Date().toISOString() })
  }])
}
