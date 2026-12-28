// Tells people with a screen reader that a passcode was wrong and, where tries
// count, how many are left before the data is erased. Nothing is shown. Never what was typed.
// The text is in the page, not in a screen, so it is still said when the app goes
// to another screen. Call this when the screen opens: screen readers only notice a
// text that changes in a place they know.
//
// Signature: createWrongPasscodeAnnouncer(ownerDocument)
// Returns { announceWrongPasscode(remainingAttemptCount), announceErasedData(),
//           announceMessage(messageText): a text that is also shown }.

const ANNOUNCER_CLASS_NAME = 'bt-wrong-passcode-announcer'
// After that, nobody should come across it.
const ANNOUNCEMENT_DURATION_MS = 10000
const ONLY_FOR_SCREEN_READERS = {
  position: 'fixed', top: '0', left: '0', width: '1px', height: '1px',
  overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap', pointerEvents: 'none'
}

let removalTimeoutId = null

export function createWrongPasscodeAnnouncer(ownerDocument) {
  let announcerElement = ownerDocument.querySelector('.' + ANNOUNCER_CLASS_NAME)
  if (!announcerElement) {
    announcerElement = ownerDocument.createElement('div')
    announcerElement.className = ANNOUNCER_CLASS_NAME
    announcerElement.setAttribute('role', 'alert')
    Object.assign(announcerElement.style, ONLY_FOR_SCREEN_READERS)
    ownerDocument.body.appendChild(announcerElement)
  }

  function announce(announcementText) {
    globalThis.clearTimeout(removalTimeoutId)
    announcerElement.textContent = announcementText
    removalTimeoutId = globalThis.setTimeout(() => { announcerElement.textContent = '' }, ANNOUNCEMENT_DURATION_MS)
  }

  return {
    announceWrongPasscode(remainingAttemptCount) {
      announce('Incorrect passcode. ' + remainingAttemptCount + (remainingAttemptCount === 1 ? ' attempt' : ' attempts') + ' remaining.')
    },
    announceErasedData() { announce('All data has been erased.') },
    announceMessage: announce
  }
}
