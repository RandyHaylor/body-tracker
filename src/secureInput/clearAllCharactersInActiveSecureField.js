import { getActiveSecureFieldRegistration } from './secureInputActiveFieldRegistry.js'

export function clearAllCharactersInActiveSecureField() {
  const activeFieldRegistration = getActiveSecureFieldRegistration()
  if (!activeFieldRegistration) return
  activeFieldRegistration.clearBuffer()
}
