import { getActiveSecureFieldRegistration } from './secureInputActiveFieldRegistry.js'

export function appendCharacterToActiveSecureField(character) {
  const activeFieldRegistration = getActiveSecureFieldRegistration()
  if (!activeFieldRegistration) return
  activeFieldRegistration.appendCharacter(character)
}
