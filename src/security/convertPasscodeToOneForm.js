// Some letters can be stored in two ways: "é" as one sign, or as "e" with an accent
// after it. Which one comes out depends on the keyboard. In this one form (Unicode NFC),
// the same passcode is the same text on every device.

export function convertPasscodeToOneForm(passcode) {
  return passcode.normalize('NFC')
}
