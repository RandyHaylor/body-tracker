// Top-level facade for the unlock-and-merge flow described in
// docs/future-work/unlock-merge-with-passcode-and-conflict-handling.md.
//
// Composes:
//   1. retrieveAndClearStashedIncomingEncryptedUserDataBlob — pop the
//      stashed file blob (shape: { salt: number[], iv: number[],
//      ciphertext: number[], version }).
//   2. Decrypt it with `passcodeFromFreshUserPrompt` (NEVER fall back to
//      the current session passcode — see Directive 1).
//   3. Load the user's existing decrypted UserData under their CURRENT
//      session passcode.
//   4. Merge incoming into existing via
//      buildMergeReportFromUserDataMergeOperation (which handles
//      same-timestamp-different-content collisions per Directive 3).
//   5. Save the merged result with the user's CURRENT session passcode.
//   6. Return the merge report.
//
// On wrong passcode: throws an EncryptedUserDataDecryptionError with
// code 'WRONG_PIN' AND re-stashes the blob so the user can retry. We
// pop-then-validate (rather than peek-then-pop) because the stash
// primitive is pop-only; the re-stash on failure restores the invariant.

import { retrieveAndClearStashedIncomingEncryptedUserDataBlob } from './retrieveAndClearStashedIncomingEncryptedUserDataBlob.js'
import { stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock } from './stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock.js'
import { deriveAesGcmKeyFromUserPasscodeAndSalt } from '../encryption/deriveAesGcmKeyFromUserPasscodeAndSalt.js'
import { decryptUserDataCiphertextWithDerivedAesGcmKey } from '../encryption/decryptUserDataCiphertextWithDerivedAesGcmKey.js'
import { loadDecryptedUserDataFromIndexedDbWithPasscode } from './loadDecryptedUserDataFromIndexedDbWithPasscode.js'
import { saveDecryptedUserDataToIndexedDbWithPasscode } from './saveDecryptedUserDataToIndexedDbWithPasscode.js'
import { getEncryptedUserDataSessionPasscode } from './getEncryptedUserDataSessionPasscode.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { buildMergeReportFromUserDataMergeOperation } from './buildMergeReportFromUserDataMergeOperation.js'
import { EncryptedUserDataDecryptionError } from './encryptedUserDataDecryptionError.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'

export async function unlockAndMergeStashedIncomingEncryptedUserDataBlobUsingPasscode(
  passcodeFromFreshUserPrompt
) {
  const stashedBlob = await retrieveAndClearStashedIncomingEncryptedUserDataBlob()
  if (stashedBlob === undefined) {
    throw new Error('No stashed incoming encrypted user-data blob to unlock')
  }

  // Attempt to decrypt the stashed blob with the freshly-prompted passcode.
  // The stash carries its own salt (came from the source device's file).
  const incomingSalt = new Uint8Array(stashedBlob.salt)
  const incomingIv = new Uint8Array(stashedBlob.iv)
  const incomingCiphertext = new Uint8Array(stashedBlob.ciphertext)

  let incomingPlaintext
  try {
    const incomingDerivedKey = await deriveAesGcmKeyFromUserPasscodeAndSalt(
      passcodeFromFreshUserPrompt,
      incomingSalt
    )
    incomingPlaintext = await decryptUserDataCiphertextWithDerivedAesGcmKey(
      { iv: incomingIv, ciphertext: incomingCiphertext },
      incomingDerivedKey
    )
  } catch (decryptError) {
    logProblem('The older backup could not be opened', decryptError)
    // Re-stash so the user can retry with a different passcode.
    await stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock(stashedBlob)
    if (decryptError instanceof EncryptedUserDataDecryptionError) {
      throw decryptError
    }
    throw new EncryptedUserDataDecryptionError(
      'WRONG_PIN',
      'Failed to decrypt stashed incoming user-data - incorrect passcode'
    )
  }

  let incomingUserData
  try {
    incomingUserData = JSON.parse(incomingPlaintext)
  } catch (parseError) {
    logProblem('The data in the older backup is damaged', parseError)
    await stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock(stashedBlob)
    throw new EncryptedUserDataDecryptionError(
      'CORRUPTED_DATA',
      'Failed to parse decrypted stashed incoming user-data as JSON'
    )
  }

  logStep('The older backup is open: merging it with the data on this device')
  // Load existing UserData under the user's current session passcode and merge.
  const sessionPasscode = getEncryptedUserDataSessionPasscode()
  return runUserDataStorageTaskExclusively(async function mergeIntoStoredUserData() {
    const existingUserData = await loadDecryptedUserDataFromIndexedDbWithPasscode(sessionPasscode)
    const baseExisting = existingUserData ?? {
      schemaVersion: incomingUserData.schemaVersion ?? 1,
      lastChangedTimestamp: null,
      userTopics: [],
      userEntries: [],
    }

    const { mergedData, report } = buildMergeReportFromUserDataMergeOperation(
      baseExisting,
      incomingUserData
    )

    // Save merged result with the SESSION passcode (NOT the incoming passcode).
    await saveDecryptedUserDataToIndexedDbWithPasscode(mergedData, sessionPasscode)

    return report
  })
}
