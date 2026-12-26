// V1 QUIRK PRESERVED VERBATIM: unlock is a plain string-equality compare
// against the in-memory session passcode. It does NOT re-decrypt the
// encrypted store. See docs/security/inactivity-lock-spec.md section 4.

export function computeUnlockResultByComparingProvidedPasscodeAgainstSessionPasscode(
  providedPasscode,
  sessionPasscode
) {
  return providedPasscode === sessionPasscode ? 'CORRECT' : 'INCORRECT';
}
