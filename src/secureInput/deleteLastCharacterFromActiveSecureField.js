import { getActiveSecureFieldRegistration } from './secureInputActiveFieldRegistry.js'

export function deleteLastCharacterFromActiveSecureField() {
  const activeFieldRegistration = getActiveSecureFieldRegistration()
  if (!activeFieldRegistration) return
  activeFieldRegistration.deleteLastCharacter()
}
